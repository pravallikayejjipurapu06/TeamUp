const User = require('../models/User');
const Project = require('../models/Project');
const Team = require('../models/Team');
const Task = require('../models/Task');
const Message = require('../models/Message');
const Report = require('../models/Report');
const Invitation = require('../models/Invitation');
const JoinRequest = require('../models/JoinRequest');
const { escapeRegex } = require('../utils/regex');

/**
 * @desc    Admin platform overview metrics
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalProjects,
      openProjects,
      totalTeams,
      totalTasks,
      openReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'suspended' }),
      Project.countDocuments(),
      Project.countDocuments({ status: 'Open' }),
      Team.countDocuments(),
      Task.countDocuments(),
      Report.countDocuments({ status: { $in: ['Open', 'Under Review'] } }),
    ]);

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        totalProjects,
        openProjects,
        totalTeams,
        totalTasks,
        openReports,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: list all users
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { search, role, status } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (status && status !== 'All') filter.status = status;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: update user status or role
 * @route   PATCH /api/admin/users/:id
 * @access  Private (Admin)
 */
const updateUserAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString() && req.body.status === 'suspended') {
      return res.status(400).json({ message: 'You cannot suspend your own admin account' });
    }

    if (req.body.status && ['active', 'suspended'].includes(req.body.status)) {
      user.status = req.body.status;
    }
    if (req.body.role && ['leader', 'member', 'admin'].includes(req.body.role)) {
      if (user._id.toString() === req.user._id.toString() && req.body.role !== 'admin') {
        return res.status(400).json({ message: 'You cannot demote your own admin account' });
      }
      user.role = req.body.role;
    }

    await user.save();
    res.json({ user, message: 'User updated successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: delete user
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
const deleteUserAdmin = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const ledProjects = await Project.find({ leader: user._id }).select('_id');
    const ledProjectIds = ledProjects.map((p) => p._id);

    if (ledProjectIds.length > 0) {
      await Promise.all([
        Team.deleteMany({ project: { $in: ledProjectIds } }),
        Invitation.deleteMany({ project: { $in: ledProjectIds } }),
        JoinRequest.deleteMany({ project: { $in: ledProjectIds } }),
        Task.deleteMany({ project: { $in: ledProjectIds } }),
        Message.deleteMany({ project: { $in: ledProjectIds } }),
        Project.deleteMany({ _id: { $in: ledProjectIds } }),
      ]);
    }

    // Remove user from teams where they are a non-leader member
    await Team.updateMany(
      { 'members.user': user._id },
      { $pull: { members: { user: user._id } } }
    );
    await Invitation.deleteMany({ $or: [{ sender: user._id }, { recipient: user._id }] });
    await JoinRequest.deleteMany({ applicant: user._id });
    await User.deleteOne({ _id: user._id });

    res.json({ message: 'User and led projects deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: list all projects (including archived)
 * @route   GET /api/admin/projects
 * @access  Private (Admin)
 */
const getAllProjectsAdmin = async (req, res, next) => {
  try {
    const projects = await Project.find()
      .populate('leader', 'name email avatar department')
      .populate('team', 'name members maxSize')
      .sort({ createdAt: -1 });
    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: update project status or featured flag
 * @route   PATCH /api/admin/projects/:id
 * @access  Private (Admin)
 */
const updateProjectAdmin = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    if (req.body.status) project.status = req.body.status;
    if (req.body.isFeatured !== undefined) project.isFeatured = Boolean(req.body.isFeatured);
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('leader', 'name email avatar')
      .populate('team', 'name members maxSize');
    res.json({ project: populated, message: 'Project updated by admin' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: list all reports
 * @route   GET /api/admin/reports
 * @access  Private (Admin)
 */
const getAllReports = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'All' ? { status } : {};
    const reports = await Report.find(filter)
      .populate('reporter', 'name email role avatar')
      .populate('resolvedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ reports });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Admin: resolve/dismiss report and optionally apply moderation action
 * @route   PATCH /api/admin/reports/:id
 * @access  Private (Admin)
 */
const resolveReport = async (req, res, next) => {
  try {
    const { status, adminNotes, action } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (action === 'suspend_user' && report.targetType === 'User') {
      await User.findByIdAndUpdate(report.targetId, { status: 'suspended' });
    } else if (action === 'archive_project' && report.targetType === 'Project') {
      await Project.findByIdAndUpdate(report.targetId, { status: 'Archived' });
    } else if (action === 'delete_message' && report.targetType === 'Message') {
      await Message.findByIdAndDelete(report.targetId);
    }

    if (status) report.status = status;
    if (adminNotes !== undefined) report.adminNotes = adminNotes;
    if (['Resolved', 'Dismissed'].includes(status)) {
      report.resolvedBy = req.user._id;
      report.resolvedAt = new Date();
    }

    await report.save();
    const populated = await Report.findById(report._id)
      .populate('reporter', 'name email role avatar')
      .populate('resolvedBy', 'name email');

    res.json({ report: populated, message: 'Report updated' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  updateUserAdmin,
  deleteUserAdmin,
  getAllProjectsAdmin,
  updateProjectAdmin,
  getAllReports,
  resolveReport,
};
