/**
 * Request Logging Middleware
 *
 * Logs HTTP requests using morgan with custom format
 */

const morgan = require('morgan');

/**
 * Custom morgan token for response time with color coding
 */
morgan.token('response-time-colored', (req, res) => {
  const responseTime = parseFloat(morgan['response-time'](req, res));
  if (responseTime < 100) return `\x1b[32m${responseTime}ms\x1b[0m`; // Green for fast
  if (responseTime < 500) return `\x1b[33m${responseTime}ms\x1b[0m`; // Yellow for moderate
  return `\x1b[31m${responseTime}ms\x1b[0m`; // Red for slow
});

/**
 * Custom morgan token for status code with color coding
 */
morgan.token('status-colored', (req, res) => {
  const status = res.statusCode;
  if (status >= 500) return `\x1b[31m${status}\x1b[0m`; // Red for server errors
  if (status >= 400) return `\x1b[33m${status}\x1b[0m`; // Yellow for client errors
  if (status >= 300) return `\x1b[36m${status}\x1b[0m`; // Cyan for redirects
  if (status >= 200) return `\x1b[32m${status}\x1b[0m`; // Green for success
  return status;
});

/**
 * Custom morgan format for development
 */
const devFormat = ':method :url :status-colored :response-time-colored :res[content-length] - :remote-addr';

/**
 * Custom morgan format for production
 */
const prodFormat = ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms';

/**
 * Create logging middleware based on environment
 *
 * @returns {Function} Morgan middleware function
 */
function createLogger() {
  const env = process.env.NODE_ENV || 'development';

  if (env === 'production') {
    // Production: Use combined format with file logging (if configured)
    return morgan(prodFormat);
  } else {
    // Development: Use custom colored format
    return morgan(devFormat);
  }
}

/**
 * Skip logging for specific routes
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {boolean} True to skip logging
 */
function skipLogging(req, res) {
  // Skip logging for health checks in production
  if (process.env.NODE_ENV === 'production' && req.url === '/health') {
    return true;
  }

  // Skip logging for static assets with 200 status
  if (req.url.match(/\.(css|js|png|jpg|jpeg|gif|ico|svg)$/) && res.statusCode === 200) {
    return true;
  }

  return false;
}

/**
 * Create logger with skip function
 *
 * @returns {Function} Morgan middleware with skip function
 */
function createLoggerWithSkip() {
  return createLogger({
    skip: skipLogging
  });
}

module.exports = {
  createLogger,
  createLoggerWithSkip,
  skipLogging
};
