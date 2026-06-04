const { Pool } = require('pg');

const isProduction = process.env.NODE_ENV === 'production';

// GCP Cloud SQL uses a Unix socket path; local dev uses TCP
const poolConfig = isProduction
  ? {
      host: process.env.DB_HOST, // /cloudsql/PROJECT:REGION:INSTANCE
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'team_task_manager',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
    };

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  if (!isProduction) console.log('✅ Connected to PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err.message);
});

module.exports = pool;
