const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  updateUserAdmin,
  deleteUserAdmin,
  getAllProjectsAdmin,
  updateProjectAdmin,
  getAllReports,
  resolveReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUserAdmin);
router.delete('/users/:id', deleteUserAdmin);
router.get('/projects', getAllProjectsAdmin);
router.patch('/projects/:id', updateProjectAdmin);
router.get('/reports', getAllReports);
router.patch('/reports/:id', resolveReport);

module.exports = router;
