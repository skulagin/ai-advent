/**
 * Simple Chatbot Server
 * Backend for OpenRouter AI chat interface
 *
 * Refactored with modular architecture:
 * - Separated routes for better organization
 * - Middleware for logging and error handling
 * - Centralized configuration
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import middleware
const { createLogger } = require('./src/middleware/logger');
const { errorHandler, notFoundHandler } = require('./src/middleware/errorHandler');

// Import routes
const chatRoutes = require('./src/routes/chat');
const modelsRoutes = require('./src/routes/models');
const healthRoutes = require('./src/routes/health');

const app = express();
const port = process.env.PORT || 3000;

// Validate environment variables
if (!process.env.OPENROUTER_API_KEY) {
  console.error('\x1b[31m[ERROR]\x1b[0m OPENROUTER_API_KEY environment variable is not set');
  console.error('Please copy .env.example to .env and add your API key');
  process.exit(1);
}

// === MIDDLEWARE ===

// CORS - Enable cross-origin requests
app.use(cors());

// Body parsing - Parse JSON request bodies
app.use(express.json());

// Request logging - Log HTTP requests (skip in test environment)
if (process.env.NODE_ENV !== 'test') {
  app.use(createLogger());
}

// Static files - Serve frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// === ROUTES ===

// API routes
app.use('/api/chat', chatRoutes);
app.use('/api/models', modelsRoutes);
app.use('/health', healthRoutes);

// Frontend route - Serve index.html for all other routes (SPA support)
app.get('*', (req, res, next) => {
  // Skip if it's an API route
  if (req.path.startsWith('/api/') || req.path.startsWith('/health')) {
    return next();
  }

  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// === ERROR HANDLING ===

// 404 handler - Catch undefined routes
app.use(notFoundHandler);

// Global error handler - Handle all errors
app.use(errorHandler);

// === START SERVER ===

const server = app.listen(port, () => {
  console.log('\x1b[36m%s\x1b[0m', '================================');
  console.log('\x1b[32m%s\x1b[0m', '  Simple Chatbot Server Started');
  console.log('\x1b[36m%s\x1b[0m', '================================');
  console.log(`Port:         ${port}`);
  console.log(`Environment:  ${process.env.NODE_ENV || 'development'}`);
  console.log(`API Key:      ${process.env.OPENROUTER_API_KEY ? '\x1b[32m✓ Set\x1b[0m' : '\x1b[31m✗ NOT SET\x1b[0m'}`);
  console.log(`Default Model: ${process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001'}`);
  console.log(`Frontend:     \x1b[34mhttp://localhost:${port}\x1b[0m`);
  console.log(`Health:       \x1b[34mhttp://localhost:${port}/health\x1b[0m`);
  console.log('\x1b[36m%s\x1b[0m', '================================\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n\x1b[33m[INFO]\x1b[0m SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('\x1b[32m[INFO]\x1b[0m HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n\x1b[33m[INFO]\x1b[0m SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('\x1b[32m[INFO]\x1b[0m HTTP server closed');
    process.exit(0);
  });
});

// Export app for testing
module.exports = app;
