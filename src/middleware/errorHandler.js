/**
 * Error Handling Middleware
 *
 * Global error handler for Express application
 */

/**
 * Custom error class for API errors
 */
class APIError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'APIError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error response formatter
 *
 * @param {Error} error - The error object
 * @param {Object} req - Express request object
 * @returns {Object} Formatted error response
 */
function formatErrorResponse(error, req) {
  const isDevelopment = process.env.NODE_ENV !== 'production';

  const response = {
    error: error.message || 'Internal server error',
    status: error.statusCode || 500,
    timestamp: new Date().toISOString(),
    path: req.path
  };

  // Include stack trace and details in development
  if (isDevelopment) {
    response.stack = error.stack;
    if (error.details) {
      response.details = error.details;
    }
  }

  return response;
}

/**
 * Log error to console with color coding
 *
 * @param {Error} error - The error object
 * @param {Object} req - Express request object
 */
function logError(error, req) {
  const timestamp = new Date().toISOString();
  const statusCode = error.statusCode || 500;

  // Color code based on severity
  let color = '\x1b[31m'; // Red for 500s
  if (statusCode < 500) color = '\x1b[33m'; // Yellow for 400s

  console.error(`${color}[ERROR ${statusCode}]\x1b[0m ${timestamp}`);
  console.error(`Path: ${req.method} ${req.path}`);
  console.error(`Message: ${error.message}`);

  if (error.details) {
    console.error(`Details:`, error.details);
  }

  // Log stack trace in development
  if (process.env.NODE_ENV !== 'production') {
    console.error(`Stack: ${error.stack}`);
  }

  console.error(''); // Empty line for readability
}

/**
 * Global error handling middleware
 *
 * @param {Error} error - The error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
function errorHandler(error, req, res, next) {
  // Log the error
  logError(error, req);

  // Don't send error response if headers already sent
  if (res.headersSent) {
    return next(error);
  }

  // Format and send error response
  const statusCode = error.statusCode || 500;
  const errorResponse = formatErrorResponse(error, req);

  res.status(statusCode).json(errorResponse);
}

/**
 * Not Found (404) middleware
 *
 * Catches requests to undefined routes
 */
function notFoundHandler(req, res, next) {
  const error = new APIError(
    `Route not found: ${req.method} ${req.path}`,
    404
  );
  next(error);
}

/**
 * Async route wrapper
 *
 * Wraps async route handlers to catch errors and pass to error middleware
 *
 * @param {Function} fn - Async route handler function
 * @returns {Function} Wrapped route handler
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validation error handler
 *
 * @param {string} field - The field that failed validation
 * @param {string} message - Validation error message
 * @returns {APIError} Validation error
 */
function validationError(field, message) {
  return new APIError(
    `Validation error: ${message}`,
    400,
    { field, message }
  );
}

module.exports = {
  APIError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
  validationError,
  formatErrorResponse,
  logError
};
