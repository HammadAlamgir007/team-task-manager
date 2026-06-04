/**
 * Ensures the request comes from an authenticated session.
 * Returns 401 JSON (not a redirect) so the React frontend can handle it.
 */
const requireAuth = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ message: 'Unauthorized. Please log in.' });
};

/**
 * Ensures the authenticated user is the creator/owner of a team.
 * Attach teamId to req.params before using this middleware.
 */
const requireTeamOwner = (pool) => async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.teamId || req.params.id);
    const userId = req.user.id;

    const result = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, userId]
    );

    const member = result.rows[0];
    if (!member || member.role !== 'owner') {
      return res.status(403).json({ message: 'Only the team owner can perform this action.' });
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireAuth, requireTeamOwner };
