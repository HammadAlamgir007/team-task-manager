const pool = require('../config/db');

// GET /teams — list all teams the current user belongs to
const getTeams = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT t.id, t.name, t.description, t.created_by, t.created_at,
              tm.role AS my_role,
              COUNT(DISTINCT tm2.user_id) AS member_count
       FROM teams t
       JOIN team_members tm  ON tm.team_id = t.id AND tm.user_id = $1
       JOIN team_members tm2 ON tm2.team_id = t.id
       GROUP BY t.id, tm.role
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );
    res.json({ teams: result.rows });
  } catch (err) {
    next(err);
  }
};

// GET /teams/:id — single team with members list
const getTeamById = async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.id);

    // Verify caller is a member of this team
    const memberCheck = await pool.query(
      'SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, req.user.id]
    );
    if (!memberCheck.rows.length) {
      return res.status(403).json({ message: 'You are not a member of this team.' });
    }

    const teamResult = await pool.query('SELECT * FROM teams WHERE id = $1', [teamId]);
    if (!teamResult.rows.length) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email, tm.role, tm.joined_at
       FROM team_members tm
       JOIN users u ON u.id = tm.user_id
       WHERE tm.team_id = $1
       ORDER BY tm.role DESC, u.name ASC`,
      [teamId]
    );

    res.json({ team: teamResult.rows[0], members: membersResult.rows });
  } catch (err) {
    next(err);
  }
};

// POST /teams — create a new team
const createTeam = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    await client.query('BEGIN');

    const teamResult = await client.query(
      `INSERT INTO teams (name, description, created_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name.trim(), description || null, userId]
    );

    const team = teamResult.rows[0];

    // Creator automatically becomes the owner member
    await client.query(
      `INSERT INTO team_members (team_id, user_id, role)
       VALUES ($1, $2, 'owner')`,
      [team.id, userId]
    );

    await client.query('COMMIT');
    res.status(201).json({ team });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

// PUT /teams/:id — update team name/description (owner only)
const updateTeam = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const teamId = parseInt(req.params.id);

    const result = await pool.query(
      `UPDATE teams SET name = COALESCE($1, name), description = COALESCE($2, description)
       WHERE id = $3 RETURNING *`,
      [name || null, description !== undefined ? description : null, teamId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    res.json({ team: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /teams/:id — delete team (owner only)
const deleteTeam = async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.id);
    await pool.query('DELETE FROM teams WHERE id = $1', [teamId]);
    res.json({ message: 'Team deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /teams/:teamId/members — add a member by email
const addMember = async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.teamId);
    const { email } = req.body;

    const userResult = await pool.query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    if (!userResult.rows.length) {
      return res.status(404).json({ message: 'No user found with that email.' });
    }

    const invitedUser = userResult.rows[0];

    // Prevent duplicate membership
    const alreadyMember = await pool.query(
      'SELECT 1 FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, invitedUser.id]
    );
    if (alreadyMember.rows.length) {
      return res.status(409).json({ message: 'User is already a member of this team.' });
    }

    await pool.query(
      `INSERT INTO team_members (team_id, user_id, role) VALUES ($1, $2, 'member')`,
      [teamId, invitedUser.id]
    );

    res.status(201).json({ message: 'Member added.', user: invitedUser });
  } catch (err) {
    next(err);
  }
};

// DELETE /teams/:teamId/members/:userId — remove a member (owner only)
const removeMember = async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.teamId);
    const targetUserId = parseInt(req.params.userId);

    // Owner cannot remove themselves
    if (targetUserId === req.user.id) {
      return res.status(400).json({ message: 'Team owner cannot remove themselves.' });
    }

    await pool.query(
      'DELETE FROM team_members WHERE team_id = $1 AND user_id = $2',
      [teamId, targetUserId]
    );

    res.json({ message: 'Member removed from team.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
};
