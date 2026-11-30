const express = require('express');
const {
  getMyTeams,
  getTeamByProject,
  updateMemberRole,
  removeMember,
} = require('../controllers/teamController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyTeams);
router.get('/project/:projectId', getTeamByProject);
router.patch('/:teamId/members/:memberId', updateMemberRole);
router.delete('/:teamId/members/:memberId', removeMember);

module.exports = router;
