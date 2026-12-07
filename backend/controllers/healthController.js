const mongoose = require('mongoose');

/**
 * GET /api/health
 * Reports server status and live MongoDB connection state.
 */
const getHealthStatus = (req, res) => {
  const readyStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbState = readyStates[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    success: true,
    message: 'Smart Inventory & Business Management API is running',
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbState,
      name: mongoose.connection.name || null,
    },
    timestamp: new Date().toISOString(),
  });
};

module.exports = { getHealthStatus };
