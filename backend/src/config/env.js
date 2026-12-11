
// Central place for configuration. Everything comes from environment variables
// (12-factor style) so the same code runs on a laptop, in Docker, and in Kubernetes.
require('dotenv').config({ quiet: true });

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,

  // Allow both local development and Kubernetes frontend origins.
  corsOrigin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : ['http://localhost:5173', 'http://localhost:8080'],

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};

// Check required environment variables at startup.
function assertRequiredEnv() {
  const missing = ['DB_NAME', 'DB_USER', 'DB_PASSWORD'].filter(
    (key) => !process.env[key]
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. See backend/.env.example`
    );
  }
}

module.exports = { config, assertRequiredEnv };
