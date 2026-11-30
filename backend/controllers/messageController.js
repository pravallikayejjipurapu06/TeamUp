const Message = require('../models/Message');
const Team = require('../models/Team');

const canAccessTeamChat = async (projectId, user) => {
  if (user.role === 'admin') return { allowed: true, team: await Team.findOne({ project: projectId }) };
  const team = await Team.findOne({ project: projectId });
  if (!team) return { allowed: false, team: null };
  const uid = user._id.toString();
  const isMember =
    team.leader.toString() === uid || team.members.some((m) => m.user.toString() === uid);
  return { allowed: isMember, team };
};

/**
 * @desc    Get team chat messages for a project
 * @route   GET /api/messages/project/:projectId
 * @access  Private (Team Members, Leader, Admin)
 */
const getProjectMessages = async (req, res, next) => {
  try {
    const { allowed } = await canAccessTeamChat(req.params.projectId, req.user);
    if (!allowed) {
      return res.status(403).json({ message: 'Join the team to view and send team messages' });
    }

    const messages = await Message.find({ project: req.params.projectId })
      .populate('sender', 'name role avatar department')
      .sort({ createdAt: 1 });

    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Post a message to a project team chat
 * @route   POST /api/messages
 * @access  Private (Team Members, Leader)
 */
const sendMessage = async (req, res, next) => {
  try {
    const { projectId, content, messageType } = req.body;
    const { allowed, team } = await canAccessTeamChat(projectId, req.user);
    if (!allowed || !team) {
      return res.status(403).json({ message: 'Only team members can send messages in this chat' });
    }

    const type =
      messageType === 'announcement' && team.leader.toString() === req.user._id.toString()
        ? 'announcement'
        : 'text';

    const message = await Message.create({
      project: projectId,
      team: team._id,
      sender: req.user._id,
      content: content.trim(),
      messageType: type,
    });

    const populated = await Message.findById(message._id).populate(
      'sender',
      'name role avatar department'
    );

    res.status(201).json({ message: populated });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a message (Sender, Project Leader, or Admin)
 * @route   DELETE /api/messages/:id
 * @access  Private
 */
const deleteMessage = async (req, res, next) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const team = await Team.findOne({ project: msg.project });
    const isSender = msg.sender.toString() === req.user._id.toString();
    const isLeader = team && team.leader.toString() === req.user._id.toString();

    if (!isSender && !isLeader && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    await Message.deleteOne({ _id: msg._id });
    res.json({ message: 'Message deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjectMessages, sendMessage, deleteMessage };
