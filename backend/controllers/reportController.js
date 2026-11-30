const Report = require('../models/Report');
const Project = require('../models/Project');
const User = require('../models/User');
const Message = require('../models/Message');

/**
 * @desc    Submit a content/behavior report (Project, User, or Message)
 * @route   POST /api/reports
 * @access  Private
 */
const createReport = async (req, res, next) => {
  try {
    const { targetType, targetId, reason, details } = req.body;

    let targetSummary = '';
    if (targetType === 'Project') {
      const proj = await Project.findById(targetId);
      if (!proj) return res.status(404).json({ message: 'Target project not found' });
      targetSummary = `Project: ${proj.title}`;
    } else if (targetType === 'User') {
      const usr = await User.findById(targetId);
      if (!usr) return res.status(404).json({ message: 'Target user not found' });
      targetSummary = `User: ${usr.name} (${usr.department || 'Student'})`;
    } else if (targetType === 'Message') {
      const msg = await Message.findById(targetId).populate('sender', 'name');
      if (!msg) return res.status(404).json({ message: 'Target message not found' });
      targetSummary = `Message by ${msg.sender?.name || 'Unknown'}: "${msg.content.slice(0, 80)}"`;
      msg.isFlagged = true;
      await msg.save();
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      targetSummary,
      reason,
      details: details?.trim() || '',
    });

    const populated = await Report.findById(report._id).populate('reporter', 'name role');
    res.status(201).json({ report: populated, message: 'Report submitted for admin review' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get reports filed by current user
 * @route   GET /api/reports/my
 * @access  Private
 */
const getMyReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 });
    res.json({ reports });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReport, getMyReports };
