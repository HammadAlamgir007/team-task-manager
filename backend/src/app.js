require('dotenv').config();

const express = require('express');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const helmet = require('helmet');
const cors = require('cors');
const passport = require('./config/passport');
const pool = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes  = require('./routes/auth');
const teamRoutes  = require('./routes/teams');
const taskRoutes  = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// ── Security headers ───────────────────────────────────────────────────────
app.use(helmet());
app.set('trust proxy', 1); // Trust Azure App Service load balancer for secure cookies

// ── CORS — allow the React frontend with credentials ───────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true, // Required for cookies/sessions
  })
);

// ── Body parsing ───────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Session store ──────────────────────────────────────────────────────────
// In production: persist sessions in PostgreSQL (Cloud SQL)
// In development: falls back to in-memory store (MemoryStore warning is expected)
const PgSession = connectPgSimple(session);

const sessionStore = isProduction
  ? new PgSession({ pool, tableName: 'session' })
  : undefined; // Uses MemoryStore in dev (fine for local development)

app.use(
  session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'dev_secret_replace_in_prod',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,                  // Not accessible via JS — XSS protection
      secure: isProduction,            // HTTPS only in production
      sameSite: isProduction ? 'none' : 'lax',
      maxAge: parseInt(process.env.SESSION_MAX_AGE) || 86400000, // 24h default
    },
  })
);

// ── Passport ───────────────────────────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());

// ── Health check ───────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV });
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use('/auth',  authRoutes);
app.use('/teams', teamRoutes);
app.use('/tasks', taskRoutes);

// ── 404 handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler (must be last) ───────────────────────────────────
app.use(errorHandler);

// ── Start server ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

module.exports = app;
