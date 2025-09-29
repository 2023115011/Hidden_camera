const jwt = require('jsonwebtoken');
const config = require('../config/config');
const logger = require('./logger');

/**
 * Generate a JWT token
 * @param {Object} payload - Data to encode in the token
 * @returns {string} JWT token
 */
const generateToken = (payload) => {
  try {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn
    });
  } catch (error) {
    logger.error('Error generating JWT token', { error: error.message });
    throw new Error('Failed to generate authentication token');
  }
};

/**
 * Generate a refresh token
 * @param {Object} payload - Data to encode in the refresh token
 * @returns {string} Refresh token
 */
const generateRefreshToken = (payload) => {
  try {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.refreshExpiresIn
    });
  } catch (error) {
    logger.error('Error generating refresh token', { error: error.message });
    throw new Error('Failed to generate refresh token');
  }
};

/**
 * Verify a JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded payload
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch (error) {
    logger.error('Error verifying JWT token', { error: error.message });
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    } else {
      throw new Error('Token verification failed');
    }
  }
};

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} Token or null if not found
 */
const extractToken = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7); // Remove 'Bearer ' prefix
};

/**
 * Generate token pair (access and refresh)
 * @param {Object} userData - User data for token payload
 * @returns {Object} Object containing accessToken and refreshToken
 */
const generateTokenPair = (userData) => {
  const payload = {
    userId: userData.id,
    email: userData.email,
    role: userData.role || 'user'
  };

  const accessToken = generateToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    accessToken,
    refreshToken,
    expiresIn: config.jwt.expiresIn
  };
};

module.exports = {
  generateToken,
  generateRefreshToken,
  verifyToken,
  extractToken,
  generateTokenPair
};
