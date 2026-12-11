// Database connection management.
// WHY a Pool: opening a new connection per request is slow. A pool keeps a few open
// connections and lends them out, which is how production Node apps talk to Postgres.
const { Pool } = require('pg');
const { config } = require('./env');

const pool = new Pool({ ...config.db, max: 10, idleTimeoutMillis: 30000 });

// An idle client can error (e.g. the DB restarts). Without this handler, Node would
// crash the whole process on an unhandled 'error' event.
pool.on('error', (err) => console.error('Unexpected PostgreSQL pool error:', err.message));

// For simple one-off queries.
const query = (text, params) => pool.query(text, params);

// For transactions: BEGIN/COMMIT must all run on the SAME connection, so we borrow one.
const getClient = () => pool.connect();

// Used by /health to prove the database is reachable.
async function checkConnection() {
  await pool.query('SELECT 1');
}

// Lets server.js close connections cleanly on shutdown (important when Kubernetes stops a pod).
const closePool = () => pool.end();

module.exports = { query, getClient, checkConnection, closePool };
