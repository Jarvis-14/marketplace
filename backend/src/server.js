const { config, assertRequiredEnv } = require('./config/env');
const { closePool } = require('./config/db');
const app = require('./app');

assertRequiredEnv();

const server = app.listen(config.port, () => {
  console.log(`Marketplace API listening on port ${config.port} (${config.nodeEnv})`);
});

// Graceful shutdown. WHY: Docker and Kubernetes stop containers by sending SIGTERM.
// We stop accepting new requests, let in-flight ones finish, close DB connections, then exit.
function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
