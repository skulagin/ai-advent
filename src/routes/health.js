/**
 * Health Check Route
 *
 * Provides application health status for monitoring
 */

const express = require('express');
const router = express.Router();

/**
 * GET /health
 *
 * Returns health status of the application
 */
router.get('/', (req, res) => {
  const healthCheck = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      unit: 'MB'
    },
    apiKey: process.env.OPENROUTER_API_KEY ? 'configured' : 'missing',
    defaultModel: process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001'
  };

  res.json(healthCheck);
});

/**
 * GET /health/ping
 *
 * Simple ping endpoint for load balancers
 */
router.get('/ping', (req, res) => {
  res.send('pong');
});

module.exports = router;
