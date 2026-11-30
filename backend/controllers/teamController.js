const Team = require('../models/Team');

/**
 * @desc    Get all teams the current user leads or belongs to
 * @route   GET /api/teams/my
 * @access  Private
 */
const getMyTeams = async (req, res, next) => {
  try {
    const teams = await Team.find({
      $or: [{ leader: req.user._id }, { 'members.user': req.user._id }],
    })
      .populate('project', 'title description category status progress maxTeamSize deadline')
      .populate('leader', 'name avatar department')
      .populate('members.user', 'name role avatar department skills availability')
      .sort({ updatedAt: -1 });

    res.json({ teams });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get team for a specific project (Team Members, Leader, or Admin only)
 * @route   GET /api/teams/project/:projectId
 * @access  Private
 */
const getTeamByProject = async (req, res, next) => {
  try {
    const team = await Team.findOne({ project: req.params.projectId })
      .populate('project', 'title category status progress maxTeamSize')
      .populate('leader', 'name avatar department')
      .populate('members.user', 'name role avatar department skills availability');

    if (!team) {
      return res.status(404).json({ message: 'Team not found for this project' });
    }

    const uid = req.user._id.toString();
    const isLeader = team.leader && team.leader._id.toString() === uid;
    const isMember = team.members.some((m) => m.user && m.user._id.toString() === uid);
    if (!isLeader && !isMember && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only team members can access private team details' });
    }

    res.json({ team });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a member's role inside the team (leader only)
 * @route   PATCH /api/teams/:teamId/members/:memberId
 * @access  Private (Team Leader)
 */
const updateMemberRole = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.teamId);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (team.leader.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the team leader can assign team roles' });
    }

    const memberEntry = team.members.find(
      (m) => m.user.toString() === req.params.memberId
    );
    if (!memberEntry) {
      return res.status(404).json({ message: 'Member not found in this team' });
    }

    memberEntry.roleInTeam = req.body.roleInTeam?.trim() || 'Member';
    await team.save();

    const populated = await Team.findById(team._id)
      .populate('leader', 'name avatar department')
      .populate('members.user', 'name role avatar department skills availability');

    res.json({ team: populated, message: 'Member role updated' });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Remove a member from a team (leader removes member, or member leaves)
 * @route   DELETE /api/teams/:teamId/members/:memberId
 * @access  Private
 */
const removeMember = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.teamId);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    const targetId = req.params.memberId;
    const requesterId = req.user._id.toString();

    if (targetId === team.leader.toString()) {
      return res.status(400).json({ message: 'Team leader cannot be removed from their own team' });
    }

    const isLeader = team.leader.toString() === requesterId;
    const isSelf = targetId === requesterId;
    if (!isLeader && !isSelf && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to remove this team member' });
    }

    const initialLen = team.members.length;
    team.members = team.members.filter((m) => m.user.toString() !== targetId);
    if (team.members.length === initialLen) {
      return res.status(404).json({ message: 'Member not found in team' });
    }

    await team.save();
    const populated = await Team.findById(team._id)
      .populate('leader', 'name avatar department')
      .populate('members.user', 'name role avatar department skills availability');

    res.json({ team: populated, message: isSelf ? 'You left the team' : 'Member removed from team' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyTeams, getTeamByProject, updateMemberRole, removeMember };
