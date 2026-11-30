const Task = require('../models/Task');
const Project = require('../models/Project');
const Team = require('../models/Team');

const recalculateProjectProgress = async (projectId) => {
  const tasks = await Task.find({ project: projectId }).select('status');
  const progress =
    tasks.length === 0
      ? 0
      : Math.round((tasks.filter((t) => t.status === 'Done').length / tasks.length) * 100);

  await Project.findByIdAndUpdate(projectId, { progress });
  return progress;
};

const isProjectMemberOrLeader = async (projectId, userId) => {
  const team = await Team.findOne({ project: projectId });
  if (!team) return { allowed: false, isLeader: false, team: null };
  const uid = userId.toString();
  const isLeader = team.leader.toString() === uid;
  const isMember = team.members.some((m) => m.user.toString() === uid);
  return { allowed: isLeader || isMember, isLeader, team };
};

/**
 * @desc    Get tasks for a specific project
 * @route   GET /api/tasks/project/:projectId
 * @access  Private (Team Members, Project Leader, or Admin)
 */
const getProjectTasks = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { allowed } = await isProjectMemberOrLeader(projectId, req.user._id);
    if (!allowed && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only team members can view project tasks' });
    }

    const filter = { project: projectId };
    if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
    if (req.query.priority && req.query.priority !== 'All') filter.priority = req.query.priority;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name avatar department')
      .populate('assignedBy', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all tasks assigned to or created by current user across projects
 * @route   GET /api/tasks/my
 * @access  Private
 */
const getMyTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({
      $or: [{ assignedTo: req.user._id }, { assignedBy: req.user._id }],
    })
      .populate('project', 'title category status progress')
      .populate('assignedTo', 'name avatar')
      .populate('assignedBy', 'name avatar')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create and assign a new task (Project Leader only)
 * @route   POST /api/tasks
 * @access  Private (leader, admin)
 */
const createTask = async (req, res, next) => {
  try {
    const { projectId, title, description, assignedTo, priority, dueDate, tags } = req.body;

    const { isLeader, team } = await isProjectMemberOrLeader(projectId, req.user._id);
    if (!team) {
      return res.status(404).json({ message: 'Project or team not found' });
    }
    if (!isLeader && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader can assign tasks' });
    }

    if (assignedTo) {
      const validAssignee = team.members.some((m) => m.user.toString() === assignedTo);
      if (!validAssignee) {
        return res.status(400).json({ message: 'Assignee must be a member of this team' });
      }
    }

    const task = await Task.create({
      project: projectId,
      title,
      description: description || '',
      assignedTo: assignedTo || undefined,
      assignedBy: req.user._id,
      priority: priority || 'Medium',
      dueDate: dueDate || undefined,
      tags: Array.isArray(tags) ? tags : [],
    });

    const progress = await recalculateProjectProgress(projectId);
    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name avatar department')
      .populate('assignedBy', 'name avatar');

    res.status(201).json({ task: populated, projectProgress: progress, message: 'Task created' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update task (leader updates any field; team member updates status)
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { allowed, isLeader, team } = await isProjectMemberOrLeader(task.project, req.user._id);
    if (!allowed && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    if (isLeader || req.user.role === 'admin') {
      if (req.body.assignedTo !== undefined && req.body.assignedTo) {
        const validAssignee = team?.members.some(
          (m) => m.user.toString() === req.body.assignedTo
        );
        if (!validAssignee) {
          return res.status(400).json({ message: 'Assignee must be a member of this team' });
        }
      }

      const fields = ['title', 'description', 'assignedTo', 'status', 'priority', 'dueDate', 'tags'];
      fields.forEach((f) => {
        if (req.body[f] !== undefined) {
          task[f] = req.body[f] === '' && f === 'assignedTo' ? undefined : req.body[f];
        }
      });
    } else {
      // Team members can update task status (e.g., Todo -> In Progress -> Review -> Done)
      if (!req.body.status) {
        return res.status(403).json({ message: 'Team members can only update task status' });
      }
      task.status = req.body.status;
    }

    await task.save();
    const progress = await recalculateProjectProgress(task.project);

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name avatar department')
      .populate('assignedBy', 'name avatar');

    res.json({ task: populated, projectProgress: progress, message: 'Task updated' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete task (Project Leader or Admin)
 * @route   DELETE /api/tasks/:id
 * @access  Private (leader, admin)
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { isLeader } = await isProjectMemberOrLeader(task.project, req.user._id);
    if (!isLeader && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader or admin can delete tasks' });
    }

    const projectId = task.project;
    await Task.deleteOne({ _id: task._id });
    const progress = await recalculateProjectProgress(projectId);

    res.json({ projectProgress: progress, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProjectTasks,
  getMyTasks,
  createTask,
  updateTask,
  deleteTask,
  recalculateProjectProgress,
};
