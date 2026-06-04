const express = require('express');
const router = express.Router();
const { register, login, logout, me } = require('../controllers/authController');
const { validate, registerSchema, loginSchema } = require('../validators/schemas');
const { requireAuth } = require('../middleware/auth');

// POST /auth/register
router.post('/register', validate(registerSchema), register);

// POST /auth/login
router.post('/login', validate(loginSchema), login);

// POST /auth/logout
router.post('/logout', requireAuth, logout);

// GET /auth/me — check current session
router.get('/me', requireAuth, me);

module.exports = router;
