require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const pool = require('../config/db');

const migrate = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // ── Users ──────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id           SERIAL PRIMARY KEY,
        name         VARCHAR(100) NOT NULL,
        email        VARCHAR(255) NOT NULL UNIQUE,
        password_hash TEXT        NOT NULL,
        created_at   TIMESTAMPTZ  DEFAULT NOW()
      );
    `);

    // ── Session store (connect-pg-simple) ──────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS session (
        sid    VARCHAR      NOT NULL COLLATE "default",
        sess   JSON         NOT NULL,
        expire TIMESTAMPTZ  NOT NULL,
        CONSTRAINT session_pkey PRIMARY KEY (sid) NOT DEFERRABLE INITIALLY IMMEDIATE
      );
      CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);
    `);

    // ── Teams ──────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(150) NOT NULL,
        description TEXT,
        created_by  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at  TIMESTAMPTZ  DEFAULT NOW()
      );
    `);

    // ── Team Members (many-to-many: users <-> teams) ───────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS team_members (
        team_id   INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role      VARCHAR(20) NOT NULL DEFAULT 'member',  -- 'owner' | 'member'
        joined_at TIMESTAMPTZ DEFAULT NOW(),
        PRIMARY KEY (team_id, user_id)
      );
    `);

    // ── Tasks ──────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id          SERIAL PRIMARY KEY,
        title       VARCHAR(255) NOT NULL,
        description TEXT,
        status      VARCHAR(20)  NOT NULL DEFAULT 'todo',  -- 'todo' | 'in_progress' | 'done'
        priority    VARCHAR(10)  NOT NULL DEFAULT 'medium',-- 'low' | 'medium' | 'high'
        team_id     INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_by  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        due_date    DATE,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // ── Auto-update updated_at on task edits ───────────────────────────────
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS set_tasks_updated_at ON tasks;
      CREATE TRIGGER set_tasks_updated_at
        BEFORE UPDATE ON tasks
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query('COMMIT');
    console.log('✅ Migration complete — all tables created.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
};

migrate();
