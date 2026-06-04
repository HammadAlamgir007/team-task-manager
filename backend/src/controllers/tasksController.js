const pool = require('../config/db');

// GET /tasks — list tasks with optional filters: ?team_id=&assigned_to=&status=&priority=
const getTasks = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { team_id, assigned_to, status, priority, search } = req.query;

    // Base query — only return tasks from teams the user belongs to
    let query = `
      SELECT
        t.id, t.title, t.description, t.status, t.priority,
        t.due_date, t.created_at, t.updated_at,
        t.team_id,
        tm.name   AS team_name,
        u.id      AS assignee_id,
        u.name    AS assignee_name,
        u.email   AS assignee_email,
        c.id      AS creator_id,
        c.name    AS creator_name
      FROM tasks t
      JOIN teams tm        ON tm.id = t.team_id
      JOIN team_members tmm ON tmm.team_id = t.team_id AND tmm.user_id = $1
      LEFT JOIN users u    ON u.id = t.assigned_to
      LEFT JOIN users c    ON c.id = t.created_by
      WHERE 1=1
    `;

    const params = [userId];
    let paramIdx = 2;

    if (team_id) {
      query += ` AND t.team_id = $${paramIdx++}`;
      params.push(parseInt(team_id));
    }

    if (assigned_to) {
      query += ` AND t.assigned_to = $${paramIdx++}`;
      params.push(parseInt(assigned_to));
    }

    if (status) {
      query += ` AND t.status = $${paramIdx++}`;
      params.push(status);
    }

    if (priority) {
      query += ` AND t.priority = $${paramIdx++}`;
      params.push(priority);
    }

    if (search) {
      query += ` AND (t.title ILIKE $${paramIdx} OR t.description ILIKE $${paramIdx})`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    query += ' ORDER BY t.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ tasks: result.rows });
  } catch (err) {
    next(err);
  }
};

// GET /tasks/:id — single task detail
const getTaskById = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
         t.id, t.title, t.description, t.status, t.priority,
         t.due_date, t.created_at, t.updated_at,
         t.team_id,
         tm.name  AS team_name,
         u.id     AS assignee_id,
         u.name   AS assignee_name,
         u.email  AS assignee_email,
         c.id     AS creator_id,
         c.name   AS creator_name
       FROM tasks t
       JOIN teams tm         ON tm.id = t.team_id
       JOIN team_members tmm ON tmm.team_id = t.team_id AND tmm.user_id = $2
       LEFT JOIN users u     ON u.id = t.assigned_to
       LEFT JOIN users c     ON c.id = t.created_by
       WHERE t.id = $1`,
      [taskId, userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Task not found or access denied.' });
    }

    res.json({ task: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// POST /tasks — create a task
const createTask = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { title, description, status, priority, team_id, assigned_to, due_date } = req.body;

    // Verify caller is a member of the target team
    const memberCheck = await pool.query(
      'SELECT 1 FROM team_members WHERE team_id = $1 AND user_id = $2',
      [team_id, userId]
    );
    if (!memberCheck.rows.length) {
      return res.status(403).json({ message: 'You are not a member of that team.' });
    }

    // If assigning to someone, verify they're also a team member
    if (assigned_to) {
      const assigneeCheck = await pool.query(
        'SELECT 1 FROM team_members WHERE team_id = $1 AND user_id = $2',
        [team_id, assigned_to]
      );
      if (!assigneeCheck.rows.length) {
        return res.status(400).json({ message: 'Assignee is not a member of this team.' });
      }
    }

    const result = await pool.query(
      `INSERT INTO tasks (title, description, status, priority, team_id, assigned_to, created_by, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        title.trim(),
        description || null,
        status || 'todo',
        priority || 'medium',
        team_id,
        assigned_to || null,
        userId,
        due_date || null,
      ]
    );

    res.status(201).json({ task: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// PUT /tasks/:id — update a task (any team member can update)
const updateTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    const userId = req.user.id;
    const { title, description, status, priority, assigned_to, due_date } = req.body;

    // Verify caller is a member of the task's team
    const accessCheck = await pool.query(
      `SELECT t.team_id FROM tasks t
       JOIN team_members tm ON tm.team_id = t.team_id AND tm.user_id = $2
       WHERE t.id = $1`,
      [taskId, userId]
    );
    if (!accessCheck.rows.length) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const { team_id } = accessCheck.rows[0];

    // If changing assignee, validate they're a team member
    if (assigned_to !== undefined && assigned_to !== null) {
      const assigneeCheck = await pool.query(
        'SELECT 1 FROM team_members WHERE team_id = $1 AND user_id = $2',
        [team_id, assigned_to]
      );
      if (!assigneeCheck.rows.length) {
        return res.status(400).json({ message: 'Assignee is not a member of this team.' });
      }
    }

    const result = await pool.query(
      `UPDATE tasks
       SET
         title       = COALESCE($1, title),
         description = COALESCE($2, description),
         status      = COALESCE($3, status),
         priority    = COALESCE($4, priority),
         assigned_to = CASE WHEN $5::boolean THEN $6 ELSE assigned_to END,
         due_date    = CASE WHEN $7::boolean THEN $8 ELSE due_date END
       WHERE id = $9
       RETURNING *`,
      [
        title || null,
        description !== undefined ? description : null,
        status || null,
        priority || null,
        assigned_to !== undefined,      // flag: should we update assigned_to?
        assigned_to ?? null,
        due_date !== undefined,          // flag: should we update due_date?
        due_date ?? null,
        taskId,
      ]
    );

    res.json({ task: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// DELETE /tasks/:id — delete a task (creator or team owner)
const deleteTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id);
    const userId = req.user.id;

    // Allow deletion if user is task creator OR team owner
    const check = await pool.query(
      `SELECT t.id FROM tasks t
       LEFT JOIN team_members tm ON tm.team_id = t.team_id AND tm.user_id = $2 AND tm.role = 'owner'
       WHERE t.id = $1 AND (t.created_by = $2 OR tm.user_id IS NOT NULL)`,
      [taskId, userId]
    );

    if (!check.rows.length) {
      return res.status(403).json({ message: 'Only the task creator or team owner can delete this task.' });
    }

    await pool.query('DELETE FROM tasks WHERE id = $1', [taskId]);
    res.json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask };
