const express = require('express');
const { body } = require('express-validator');
const {
  sendInvitation,
  getMyInvitations,
  respondToInvitation,
  cancelInvitation,
} = require('../controllers/invitationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getMyInvitations);
router.post(
  '/',
  authorize('leader', 'admin'),
  [
    body('projectId').notEmpty().withMessage('Project ID is required'),
    body('recipientId').notEmpty().withMessage('Recipient student ID is required'),
    validateRequest,
  ],
  sendInvitation
);
router.patch(
  '/:id/respond',
  [
    body('status').isIn(['Accepted', 'Declined']).withMessage('Status must be Accepted or Declined'),
    validateRequest,
  ],
  respondToInvitation
);
router.patch('/:id/cancel', cancelInvitation);

module.exports = router;
