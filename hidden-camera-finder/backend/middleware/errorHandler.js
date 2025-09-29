const logger = require('../utils/logger');

/**
 * Global error handling middleware for Express
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function errorHandler(err, req, res, next) {
  // Log security events
  if (err.statusCode === 401 || err.statusCode === 403) {
    logger.security('Unauthorized Access Attempt', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.url,
      method: req.method,
      requestId: req.id
    });
  }

  // Log rate limiting events
  if (err.statusCode === 429) {
    logger.security('Rate Limit Exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.url,
      method: req.method,
      requestId: req.id
    });
  }

  // Enhanced error logging
  logger.error('Unhandled error occurred', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    requestId: req.id,
    timestamp: new Date().toISOString(),
    body: req.body,
    query: req.query,
    params: req.params
  });

  // Determine status code
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized';
  } else if (err.name === 'ForbiddenError') {
    statusCode = 403;
    message = 'Forbidden';
  } else if (err.name === 'NotFoundError') {
    statusCode = 404;
    message = 'Not Found';
  } else if (err.code === 'EBADCSRFTOKEN') {
    statusCode = 403;
    message = 'Invalid CSRF token';
  } else if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Service Unavailable';
  } else if (err.code === 'ENOENT') {
    statusCode = 404;
    message = 'File Not Found';
  } else if (err.code === 'EACCES') {
    statusCode = 403;
    message = 'Permission Denied';
  }

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  const errorResponse = {
    success: false,
    error: {
      message: message,
      requestId: req.id,
      ...(isDevelopment && {
        details: err.message,
        stack: err.stack,
        originalError: err.name
      })
    },
    timestamp: new Date().toISOString(),
    path: req.url
  };

  res.status(statusCode).json(errorResponse);
}

/**
 * Handle 404 errors
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      message: 'Endpoint not found',
      details: `The requested resource ${req.method} ${req.url} was not found`
    },
    timestamp: new Date().toISOString(),
    path: req.url
  });
}

/**
 * Async error wrapper for route handlers
 * @param {Function} fn - Route handler function
 * @returns {Function} Wrapped function
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler
};
