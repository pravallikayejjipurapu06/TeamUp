const express = require('express');
const { body } = require('express-validator');
const { getUsers, getUserById, updateProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getUsers);
router.put(
  '/profile',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('availability')
      .optional()
      .isIn(['Available', 'Busy', 'Open to Collaborate'])
      .withMessage('Invalid availability value'),
    validateRequest,
  ],
  updateProfile
);
router.get('/:id', getUserById);

module.exports = router;
