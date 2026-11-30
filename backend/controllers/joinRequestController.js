const JoinRequest = require('../models/JoinRequest');
const Invitation = require('../models/Invitation');
const Project = require('../models/Project');
const Team = require('../models/Team');

/**
 * @desc    Request to join a project team
 * @route   POST /api/join-requests
 * @access  Private
 */
const createJoinRequest = async (req, res, next) => {
  try {
    const { projectId, message, skillsOffered } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (['Completed', 'Archived'].includes(project.status)) {
      return res.status(400).json({ message: 'This project is no longer accepting new members' });
    }

    const team = await Team.findOne({ project: project._id });
    if (!team) {
      return res.status(404).json({ message: 'Team not found for this project' });
    }

    if (team.members.length >= team.maxSize) {
      return res.status(400).json({ message: 'This team is already full' });
    }

    const alreadyMember = team.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ message: 'You are already a member of this team' });
    }

    const existing = await JoinRequest.findOne({
      project: project._id,
      applicant: req.user._id,
      status: 'Pending',
    });
    if (existing) {
      return res.status(409).json({ message: 'You already have a pending join request for this project' });
    }

    const joinRequest = await JoinRequest.create({
      project: project._id,
      team: team._id,
      applicant: req.user._id,
      leader: project.leader,
      message: message?.trim() || '',
      skillsOffered: Array.isArray(skillsOffered) ? skillsOffered : req.user.skills || [],
    });

    const populated = await JoinRequest.findById(joinRequest._id)
      .populate('project', 'title category status maxTeamSize')
      .populate('applicant', 'name avatar department skills')
      .populate('leader', 'name avatar');

    res.status(201).json({ joinRequest: populated, message: 'Join request submitted' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get join requests sent by user AND requests received for projects they lead
 * @route   GET /api/join-requests
 * @access  Private
 */
const getJoinRequests = async (req, res, next) => {
  try {
    const [outgoing, incoming] = await Promise.all([
      JoinRequest.find({ applicant: req.user._id })
        .populate('project', 'title category status maxTeamSize')
        .populate('leader', 'name avatar department')
        .sort({ createdAt: -1 }),
      JoinRequest.find({ leader: req.user._id })
        .populate('project', 'title category status maxTeamSize')
        .populate('applicant', 'name avatar department academicYear skills bio')
        .populate('team', 'name members maxSize')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ outgoing, incoming });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Approve or reject a join request (Project Leader only)
 * @route   PATCH /api/join-requests/:id/review
 * @access  Private (leader, admin)
 */
const reviewJoinRequest = async (req, res, next) => {
  try {
    const { status, roleInTeam } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Approved or Rejected' });
    }

    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ message: 'Join request not found' });
    }

    if (joinRequest.leader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader can review join requests' });
    }

    if (joinRequest.status !== 'Pending') {
      return res.status(400).json({ message: `Request already ${joinRequest.status.toLowerCase()}` });
    }

    if (status === 'Approved') {
      const team = await Team.findById(joinRequest.team);
      if (!team) {
        return res.status(404).json({ message: 'Team no longer exists' });
      }
      const alreadyInTeam = team.members.some(
        (m) => m.user.toString() === joinRequest.applicant.toString()
      );
      if (!alreadyInTeam) {
        if (team.members.length >= team.maxSize) {
          return res.status(400).json({ message: 'Cannot approve: team is already at full capacity' });
        }
        team.members.push({
          user: joinRequest.applicant,
          roleInTeam: roleInTeam?.trim() || 'Team Member',
        });
        await team.save();
      }

      await Invitation.updateMany(
        { project: joinRequest.project, recipient: joinRequest.applicant, status: 'Pending' },
        { status: 'Accepted', respondedAt: new Date() }
      );
    }

    joinRequest.status = status;
    joinRequest.reviewedAt = new Date();
    await joinRequest.save();

    const populated = await JoinRequest.findById(joinRequest._id)
      .populate('project', 'title category status')
      .populate('applicant', 'name avatar department skills');

    res.json({ joinRequest: populated, message: `Join request ${status.toLowerCase()}` });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Withdraw own pending join request
 * @route   PATCH /api/join-requests/:id/withdraw
 * @access  Private
 */
const withdrawJoinRequest = async (req, res, next) => {
  try {
    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ message: 'Join request not found' });
    }
    if (joinRequest.applicant.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the applicant can withdraw this request' });
    }
    if (joinRequest.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be withdrawn' });
    }

    joinRequest.status = 'Withdrawn';
    await joinRequest.save();
    res.json({ joinRequest, message: 'Join request withdrawn' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createJoinRequest,
  getJoinRequests,
  reviewJoinRequest,
  withdrawJoinRequest,
};
