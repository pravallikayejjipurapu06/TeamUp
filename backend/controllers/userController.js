const User = require('../models/User');
const Project = require('../models/Project');
const Team = require('../models/Team');
const { sanitizeUser, sanitizePublicUser } = require('./authController');
const { escapeRegex } = require('../utils/regex');

/**
 * @desc    Browse student directory with search, skill, interest, and availability filters
 * @route   GET /api/users
 * @access  Private
 */
const getUsers = async (req, res, next) => {
  try {
    const { search, skill, interest, availability, role, department } = req.query;
    const filter = { status: 'active', role: { $in: ['leader', 'member'] } };

    if (role && ['leader', 'member'].includes(role)) {
      filter.role = role;
    }
    if (availability) {
      filter.availability = availability;
    }
    if (department && department.trim()) {
      filter.department = new RegExp(escapeRegex(department), 'i');
    }
    if (skill && skill.trim()) {
      filter.skills = { $in: [new RegExp(escapeRegex(skill), 'i')] };
    }
    if (interest && interest.trim()) {
      filter.interests = { $in: [new RegExp(escapeRegex(interest), 'i')] };
    }
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: regex },
        { department: regex },
        { bio: regex },
        { skills: regex },
        { interests: regex },
      ];
    }

    const users = await User.find(filter)
      .select('-password -email -status')
      .sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get a student's public profile and their projects/teams
 * @route   GET /api/users/:id
 * @access  Private
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isSelfOrAdmin =
      req.user._id.toString() === user._id.toString() || req.user.role === 'admin';

    const teams = await Team.find({ 'members.user': user._id })
      .populate('project', 'title category status progress maxTeamSize')
      .select('name project members maxSize');

    const ledProjects = await Project.find({ leader: user._id }).select(
      'title category status progress maxTeamSize createdAt'
    );

    res.json({
      user: isSelfOrAdmin ? sanitizeUser(user) : sanitizePublicUser(user),
      teams,
      ledProjects,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update logged-in user's profile (skills, interests, bio, links, etc.)
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'avatar',
      'department',
      'academicYear',
      'bio',
      'skills',
      'interests',
      'availability',
      'githubUrl',
      'portfolioUrl',
    ];

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if ((field === 'skills' || field === 'interests') && Array.isArray(req.body[field])) {
          user[field] = [...new Set(req.body[field].map((s) => s.trim()).filter(Boolean))];
        } else {
          user[field] = req.body[field];
        }
      }
    });

    await user.save();
    res.json({ user: sanitizeUser(user), message: 'Profile updated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getUsers, getUserById, updateProfile };
