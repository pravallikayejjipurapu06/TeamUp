const express = require('express');
const { body } = require('express-validator');
const {
  getProjectTasks,
  getMyTasks,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyTasks);
router.get('/project/:projectId', getProjectTasks);

router.post(
  '/',
  authorize('leader', 'admin'),
  [
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('title').trim().notEmpty().withMessage('Task title is required'),
    body('priority')
      .optional()
      .isIn(['Low', 'Medium', 'High', 'Urgent'])
      .withMessage('Invalid priority'),
    validateRequest,
  ],
  createTask
);

router.put(
  '/:id',
  [
    body('status')
      .optional()
      .isIn(['Todo', 'In Progress', 'Review', 'Done'])
      .withMessage('Invalid task status'),
    validateRequest,
  ],
  updateTask
);

router.delete('/:id', authorize('leader', 'admin'), deleteTask);

module.exports = router;
