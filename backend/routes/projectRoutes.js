const express = require('express');
const { body } = require('express-validator');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getProjects);
router.get('/:id', getProjectById);

router.post(
  '/',
  authorize('leader', 'admin'),
  [
    body('title').trim().notEmpty().withMessage('Project title is required'),
    body('description').trim().notEmpty().withMessage('Project description is required'),
    body('maxTeamSize')
      .optional()
      .isInt({ min: 2, max: 20 })
      .withMessage('Team size must be between 2 and 20'),
    validateRequest,
  ],
  createProject
);

router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Project title cannot be empty'),
    body('maxTeamSize')
      .optional()
      .isInt({ min: 2, max: 20 })
      .withMessage('Team size must be between 2 and 20'),
    validateRequest,
  ],
  updateProject
);

router.delete('/:id', deleteProject);

module.exports = router;
