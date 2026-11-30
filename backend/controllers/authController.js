const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../config/env');

const generateToken = (id) =>
  jwt.sign({ id }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  department: user.department,
  academicYear: user.academicYear,
  bio: user.bio,
  skills: user.skills,
  interests: user.interests,
  availability: user.availability,
  githubUrl: user.githubUrl,
  portfolioUrl: user.portfolioUrl,
  status: user.status,
  createdAt: user.createdAt,
});

const sanitizePublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  role: user.role,
  avatar: user.avatar,
  department: user.department,
  academicYear: user.academicYear,
  bio: user.bio,
  skills: user.skills,
  interests: user.interests,
  availability: user.availability,
  githubUrl: user.githubUrl,
  portfolioUrl: user.portfolioUrl,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new student (Team Leader or Team Member)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      academicYear,
      bio,
      skills,
      interests,
    } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    // Self-registration only permits student roles ('leader' or 'member')
    const assignedRole = role === 'leader' ? 'leader' : 'member';

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      department: department || 'Computer Science',
      academicYear: academicYear || 'Junior',
      bio: bio || '',
      skills: Array.isArray(skills) ? skills : [],
      interests: Array.isArray(interests) ? interests : [],
    });

    const token = generateToken(user._id);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Login user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Your account has been suspended by an administrator' });
    }

    const token = generateToken(user._id);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get current logged-in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

module.exports = { register, login, getMe, sanitizeUser, sanitizePublicUser };
