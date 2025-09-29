const { verifyToken, extractToken } = require('../utils/jwt');
const logger = require('../utils/logger');

/**
 * Middleware to authenticate JWT tokens
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractToken(authHeader);

    if (!token) {
      logger.warn('Authentication failed: No token provided', {
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
      return res.status(401).json({
        error: 'Access Denied',
        message: 'No authentication token provided'
      });
    }

    const decoded = verifyToken(token);
    req.user = decoded; // Attach user data to request

    logger.info('Authentication successful', {
      userId: decoded.userId,
      email: decoded.email
    });

    next();
  } catch (error) {
    logger.error('Authentication error', {
      error: error.message,
      ip: req.ip
    });

    if (error.message === 'Token has expired') {
      return res.status(401).json({
        error: 'Token Expired',
        message: 'Your session has expired. Please login again.'
      });
    } else if (error.message === 'Invalid token') {
      return res.status(401).json({
        error: 'Invalid Token',
        message: 'Invalid authentication token'
      });
    } else {
      return res.status(500).json({
        error: 'Authentication Error',
        message: 'An error occurred during authentication'
      });
    }
  }
};

/**
 * Middleware to check if user has required role
 * @param {string|string[]} roles - Required role(s)
 * @returns {Function} Middleware function
 */
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }

    const userRole = req.user.role || 'user';
    const allowedRoles = Array.isArray(roles) ? roles : [roles];

    if (!allowedRoles.includes(userRole)) {
      logger.warn('Access denied: Insufficient permissions', {
        userId: req.user.userId,
        userRole,
        requiredRoles: allowedRoles
      });

      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions to access this resource'
      });
    }

    next();
  };
};

/**
 * Middleware for optional authentication (doesn't fail if no token)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractToken(authHeader);

    if (token) {
      const decoded = verifyToken(token);
      req.user = decoded;
    }

    next();
  } catch (error) {
    // For optional auth, we don't fail on errors, just continue without user
    logger.debug('Optional authentication failed, continuing without user', {
      error: error.message
    });
    next();
  }
};

module.exports = {
  authenticateToken,
  requireRole,
  optionalAuth
};
