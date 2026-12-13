const { getDatabaseStatus } = require('../config/db');

function getHealth(_req, res) {
  const dbStatus = getDatabaseStatus();
  const isHealthy = dbStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'opsready-api',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  getHealth,
};
