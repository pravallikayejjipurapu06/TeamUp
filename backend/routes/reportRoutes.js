const express = require('express');
const { body } = require('express-validator');
const { createReport, getMyReports } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyReports);
router.post(
  '/',
  [
    body('targetType')
      .isIn(['Project', 'User', 'Message'])
      .withMessage('Target type must be Project, User, or Message'),
    body('targetId').notEmpty().withMessage('Target ID is required'),
    body('reason')
      .isIn([
        'Spam',
        'Harassment',
        'Inappropriate Content',
        'Fake Project',
        'Academic Misconduct',
        'Other',
      ])
      .withMessage('Valid reason is required'),
    validateRequest,
  ],
  createReport
);

module.exports = router;
