const bcrypt = require('bcryptjs');
const passport = require('../config/passport');
const pool = require('../config/db');

const SALT_ROUNDS = 12;

// POST /auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check if email already exists
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), email.toLowerCase(), passwordHash]
    );

    const user = result.rows[0];

    // Automatically log the user in after registration
    req.login(user, (err) => {
      if (err) return next(err);
      return res.status(201).json({ user });
    });
  } catch (err) {
    next(err);
  }
};

// POST /auth/login
const login = (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ message: info?.message || 'Login failed.' });

    req.login(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      return res.status(200).json({ user });
    });
  })(req, res, next);
};

// POST /auth/logout
const logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      return res.status(200).json({ message: 'Logged out successfully.' });
    });
  });
};

// GET /auth/me — returns current session user
const me = (req, res) => {
  res.status(200).json({ user: req.user });
};

module.exports = { register, login, logout, me };
