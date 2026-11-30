const express = require('express');
const { body } = require('express-validator');
const {
  createJoinRequest,
  getJoinRequests,
  reviewJoinRequest,
  withdrawJoinRequest,
} = require('../controllers/joinRequestController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getJoinRequests);
router.post(
  '/',
  [body('projectId').notEmpty().withMessage('Project ID is required'), validateRequest],
  createJoinRequest
);
router.patch(
  '/:id/review',
  authorize('leader', 'admin'),
  [
    body('status').isIn(['Approved', 'Rejected']).withMessage('Status must be Approved or Rejected'),
    validateRequest,
  ],
  reviewJoinRequest
);
router.patch('/:id/withdraw', withdrawJoinRequest);

module.exports = router;
