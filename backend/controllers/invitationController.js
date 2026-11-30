const Invitation = require('../models/Invitation');
const JoinRequest = require('../models/JoinRequest');
const Project = require('../models/Project');
const Team = require('../models/Team');
const User = require('../models/User');

/**
 * @desc    Send a project invitation to a student (Project Leader only)
 * @route   POST /api/invitations
 * @access  Private (leader, admin)
 */
const sendInvitation = async (req, res, next) => {
  try {
    const { projectId, recipientId, roleOffered, message } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.leader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the project leader can send invitations' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient || recipient.status !== 'active') {
      return res.status(404).json({ message: 'Recipient student not found or inactive' });
    }
    if (recipient._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot invite yourself' });
    }

    const team = await Team.findOne({ project: project._id });
    if (!team) {
      return res.status(404).json({ message: 'Team not found for this project' });
    }

    if (team.members.length >= team.maxSize) {
      return res.status(400).json({ message: 'Team has already reached maximum capacity' });
    }

    const alreadyInTeam = team.members.some((m) => m.user.toString() === recipientId);
    if (alreadyInTeam) {
      return res.status(400).json({ message: 'Student is already a member of this team' });
    }

    const existingInvite = await Invitation.findOne({
      project: project._id,
      recipient: recipientId,
      status: 'Pending',
    });
    if (existingInvite) {
      return res.status(409).json({ message: 'A pending invitation already exists for this student' });
    }

    const invitation = await Invitation.create({
      project: project._id,
      team: team._id,
      sender: req.user._id,
      recipient: recipientId,
      roleOffered: roleOffered?.trim() || 'Team Member',
      message: message?.trim() || '',
    });

    const populated = await Invitation.findById(invitation._id)
      .populate('project', 'title category status maxTeamSize')
      .populate('sender', 'name avatar department')
      .populate('recipient', 'name avatar department skills');

    res.status(201).json({ invitation: populated, message: 'Invitation sent successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get invitations sent by or received by current user
 * @route   GET /api/invitations
 * @access  Private
 */
const getMyInvitations = async (req, res, next) => {
  try {
    const [received, sent] = await Promise.all([
      Invitation.find({ recipient: req.user._id })
        .populate('project', 'title category status maxTeamSize requiredSkills')
        .populate('sender', 'name avatar department')
        .populate('team', 'name members maxSize')
        .sort({ createdAt: -1 }),
      Invitation.find({ sender: req.user._id })
        .populate('project', 'title category status maxTeamSize')
        .populate('recipient', 'name avatar department skills')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ received, sent });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Accept or decline an invitation (Recipient only)
 * @route   PATCH /api/invitations/:id/respond
 * @access  Private
 */
const respondToInvitation = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Accepted', 'Declined'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Accepted or Declined' });
    }

    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the invited student can respond' });
    }

    if (invitation.status !== 'Pending') {
      return res.status(400).json({ message: `Invitation already ${invitation.status.toLowerCase()}` });
    }

    if (status === 'Accepted') {
      const team = await Team.findById(invitation.team);
      if (!team) {
        return res.status(404).json({ message: 'Associated team no longer exists' });
      }
      const alreadyInTeam = team.members.some(
        (m) => m.user.toString() === req.user._id.toString()
      );
      if (!alreadyInTeam) {
        if (team.members.length >= team.maxSize) {
          return res.status(400).json({ message: 'Cannot accept: team is now at full capacity' });
        }
        team.members.push({
          user: req.user._id,
          roleInTeam: invitation.roleOffered || 'Member',
        });
        await team.save();
      }

      // Mark any pending join request from this user for the same project as Approved
      await JoinRequest.updateMany(
        { project: invitation.project, applicant: req.user._id, status: 'Pending' },
        { status: 'Approved', reviewedAt: new Date() }
      );
    }

    invitation.status = status;
    invitation.respondedAt = new Date();
    await invitation.save();

    const populated = await Invitation.findById(invitation._id)
      .populate('project', 'title category status')
      .populate('sender', 'name avatar')
      .populate('recipient', 'name avatar');

    res.json({ invitation: populated, message: `Invitation ${status.toLowerCase()}` });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Cancel a pending invitation (Sender only)
 * @route   PATCH /api/invitations/:id/cancel
 * @access  Private
 */
const cancelInvitation = async (req, res, next) => {
  try {
    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
      return res.status(404).json({ message: 'Invitation not found' });
    }

    if (invitation.sender.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the sender can cancel this invitation' });
    }

    if (invitation.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending invitations can be cancelled' });
    }

    invitation.status = 'Cancelled';
    await invitation.save();
    res.json({ invitation, message: 'Invitation cancelled' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sendInvitation,
  getMyInvitations,
  respondToInvitation,
  cancelInvitation,
};
