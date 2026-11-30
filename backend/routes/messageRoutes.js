const express = require('express');
const { body } = require('express-validator');
const {
  getProjectMessages,
  sendMessage,
  deleteMessage,
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/project/:projectId', getProjectMessages);
router.post(
  '/',
  [
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('content').trim().notEmpty().withMessage('Message content is required'),
    validateRequest,
  ],
  sendMessage
);
router.delete('/:id', deleteMessage);

module.exports = router;
