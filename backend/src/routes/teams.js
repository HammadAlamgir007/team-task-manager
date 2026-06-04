const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const {
  getTeams, getTeamById, createTeam, updateTeam, deleteTeam,
  addMember, removeMember,
} = require('../controllers/teamsController');
const { requireAuth, requireTeamOwner } = require('../middleware/auth');
const { validate, createTeamSchema, addMemberSchema } = require('../validators/schemas');
const { inviteMember } = require('../controllers/inviteController');

// All team routes require authentication
router.use(requireAuth);

// GET  /teams
router.get('/', getTeams);

// GET  /teams/:id
router.get('/:id', getTeamById);

// POST /teams
router.post('/', validate(createTeamSchema), createTeam);

// PUT  /teams/:id  (owner only)
router.put('/:id', requireTeamOwner(pool), validate(createTeamSchema), updateTeam);

// DELETE /teams/:id  (owner only)
router.delete('/:id', requireTeamOwner(pool), deleteTeam);

// POST /teams/:teamId/members  (owner only)
router.post('/:teamId/members', requireTeamOwner(pool), validate(addMemberSchema), addMember);

// DELETE /teams/:teamId/members/:userId  (owner only)
router.delete('/:teamId/members/:userId', requireTeamOwner(pool), removeMember);

// POST /teams/:teamId/invite  (owner only) — Bonus: stubbed email invite
router.post('/:teamId/invite', requireTeamOwner(pool), inviteMember);

module.exports = router;
