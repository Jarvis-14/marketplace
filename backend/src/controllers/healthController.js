const db = require('../config/db');

// WHY the health check also pings the database: "process is running" is not the same as
// "app can serve customers". Docker health checks and Kubernetes probes will call this later,
// and a 503 tells them to stop sending traffic until the database is back.
async function health(req, res) {
  try {
    await db.checkConnection();
    res.json({ status: 'ok', database: 'connected', uptimeSeconds: Math.round(process.uptime()) });
  } catch (err) {
    res.status(503).json({ status: 'unhealthy', database: 'disconnected' });
  }
}

module.exports = { health };
