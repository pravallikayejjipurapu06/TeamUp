const Project = require('../models/Project');
const Team = require('../models/Team');
const Invitation = require('../models/Invitation');
const JoinRequest = require('../models/JoinRequest');
const Task = require('../models/Task');
const Message = require('../models/Message');
const { escapeRegex } = require('../utils/regex');

const populateProjectQuery = (query) =>
  query
    .populate('leader', 'name role avatar department academicYear skills')
    .populate({
      path: 'team',
      populate: {
        path: 'members.user',
        select: 'name role avatar department skills availability',
      },
    });

/**
 * @desc    List all projects with search, category, skill, interest, status, and scope filters
 * @route   GET /api/projects
 * @access  Private
 */
const getProjects = async (req, res, next) => {
  try {
    const { search, category, skill, interest, status, mine } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      filter.status = status;
    } else if (!mine && req.user.role !== 'admin') {
      filter.status = { $ne: 'Archived' };
    }

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (skill && skill.trim()) {
      filter.requiredSkills = { $in: [new RegExp(escapeRegex(skill), 'i')] };
    }
    if (interest && interest.trim()) {
      filter.interests = { $in: [new RegExp(escapeRegex(interest), 'i')] };
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { requiredSkills: regex },
        { interests: regex },
      ];
    }

    if (mine === 'true') {
      const myTeams = await Team.find({ 'members.user': req.user._id }).select('project');
      const teamProjectIds = myTeams.map((t) => t.project);
      const mineCondition = [{ leader: req.user._id }, { _id: { $in: teamProjectIds } }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: mineCondition }];
        delete filter.$or;
      } else {
        filter.$or = mineCondition;
      }
    }

    const projects = await populateProjectQuery(
      Project.find(filter).sort({ isFeatured: -1, createdAt: -1 })
    );

    const userSkills = new Set((req.user.skills || []).map((s) => s.toLowerCase()));
    const userInterests = new Set((req.user.interests || []).map((i) => i.toLowerCase()));

    const enriched = projects.map((proj) => {
      const obj = proj.toObject();
      const matchedSkills = (obj.requiredSkills || []).filter((s) =>
        userSkills.has(s.toLowerCase())
      );
      const matchedInterests = (obj.interests || []).filter((i) =>
        userInterests.has(i.toLowerCase())
      );
      const totalCriteria = (obj.requiredSkills?.length || 0) + (obj.interests?.length || 0);
      const matchScore =
        totalCriteria > 0
          ? Math.round(((matchedSkills.length + matchedInterests.length) / totalCriteria) * 100)
          : 0;
      return {
        ...obj,
        matchedSkills,
        matchScore,
      };
    });

    res.json({ projects: enriched });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single project with team, task counts, and user relationship metadata
 * @route   GET /api/projects/:id
 * @access  Private
 */
const getProjectById = async (req, res, next) => {
  try {
    const project = await populateProjectQuery(Project.findById(req.params.id));
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const tasks = await Task.find({ project: project._id }).select('status');
    const taskStats = {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'Todo').length,
      inProgress: tasks.filter((t) => t.status === 'In Progress').length,
      review: tasks.filter((t) => t.status === 'Review').length,
      done: tasks.filter((t) => t.status === 'Done').length,
    };

    const userId = req.user._id.toString();
    const isLeader = project.leader ? project.leader._id.toString() === userId : false;
    const isMember =
      project.team?.members?.some((m) => m.user && m.user._id.toString() === userId) || false;

    const pendingJoinRequest = await JoinRequest.findOne({
      project: project._id,
      applicant: req.user._id,
      status: 'Pending',
    });

    const pendingInvitation = await Invitation.findOne({
      project: project._id,
      recipient: req.user._id,
      status: 'Pending',
    });

    res.json({
      project,
      taskStats,
      membership: {
        isLeader,
        isMember,
        pendingJoinRequest,
        pendingInvitation,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create a project and automatically initialize its Team
 * @route   POST /api/projects
 * @access  Private (leader, admin)
 */
const createProject = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      requiredSkills,
      interests,
      maxTeamSize,
      deadline,
      teamName,
    } = req.body;

    const cleanSkills = Array.isArray(requiredSkills)
      ? [...new Set(requiredSkills.map((s) => s.trim()).filter(Boolean))]
      : [];
    const cleanInterests = Array.isArray(interests)
      ? [...new Set(interests.map((i) => i.trim()).filter(Boolean))]
      : [];

    const project = await Project.create({
      title,
      description,
      category: category || 'Web Development',
      leader: req.user._id,
      requiredSkills: cleanSkills,
      interests: cleanInterests,
      maxTeamSize: Number(maxTeamSize) || 4,
      deadline: deadline || undefined,
      status: 'Open',
      progress: 0,
    });

    const team = await Team.create({
      name: teamName?.trim() || `${title} Team`,
      project: project._id,
      leader: req.user._id,
      maxSize: project.maxTeamSize,
      members: [
        {
          user: req.user._id,
          roleInTeam: 'Team Leader',
        },
      ],
    });

    project.team = team._id;
    await project.save();

    const populated = await populateProjectQuery(Project.findById(project._id));
    res.status(201).json({ project: populated, message: 'Project and team created successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a project
 * @route   PUT /api/projects/:id
 * @access  Private (Project Leader or Admin)
 */
const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.leader?.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader or admin can update this project' });
    }

    const team = await Team.findOne({ project: project._id });
    if (req.body.maxTeamSize !== undefined && team) {
      const nextSize = Number(req.body.maxTeamSize);
      if (nextSize < team.members.length) {
        return res.status(400).json({
          message: `Team size cannot be less than current member count (${team.members.length})`,
        });
      }
      team.maxSize = nextSize;
      await team.save();
    }

    if (
      req.body.status !== undefined &&
      !['Open', 'In Progress', 'Completed', 'Archived'].includes(req.body.status)
    ) {
      return res.status(400).json({ message: 'Invalid project status' });
    }

    const editable = [
      'title',
      'description',
      'category',
      'requiredSkills',
      'interests',
      'maxTeamSize',
      'status',
      'deadline',
    ];
    editable.forEach((field) => {
      if (req.body[field] !== undefined) {
        if ((field === 'requiredSkills' || field === 'interests') && Array.isArray(req.body[field])) {
          project[field] = [...new Set(req.body[field].map((s) => String(s).trim()).filter(Boolean))];
        } else {
          project[field] = req.body[field];
        }
      }
    });

    await project.save();
    const populated = await populateProjectQuery(Project.findById(project._id));
    res.json({ project: populated, message: 'Project updated successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a project and all related records
 * @route   DELETE /api/projects/:id
 * @access  Private (Project Leader or Admin)
 */
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.leader?.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader or admin can delete this project' });
    }

    await Promise.all([
      Team.deleteMany({ project: project._id }),
      Invitation.deleteMany({ project: project._id }),
      JoinRequest.deleteMany({ project: project._id }),
      Task.deleteMany({ project: project._id }),
      Message.deleteMany({ project: project._id }),
      Project.deleteOne({ _id: project._id }),
    ]);

    res.json({ message: 'Project and associated team data deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
};
