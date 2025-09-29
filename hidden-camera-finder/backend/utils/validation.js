/**
 * Environment validation utilities
 * Ensures all required environment variables are set
 */

const logger = require('./logger');

/**
 * Validates that all required environment variables are present
 * @throws {Error} If required environment variables are missing
 */
function validateEnvironment() {
  const requiredVars = [
    'NODE_ENV'
  ];

  const optionalVars = [
    'PORT',
    'ALLOWED_ORIGINS',
    'RATE_LIMIT_MAX',
    'LOG_LEVEL'
  ];

  const missing = [];
  const warnings = [];

  // Check required variables
  requiredVars.forEach(varName => {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  });

  // Check optional variables and warn if not set
  optionalVars.forEach(varName => {
    if (!process.env[varName]) {
      warnings.push(varName);
    }
  });

  if (missing.length > 0) {
    const error = new Error(`Missing required environment variables: ${missing.join(', ')}`);
    logger.error('Environment validation failed:', error.message);
    throw error;
  }

  if (warnings.length > 0) {
    logger.warn(`Optional environment variables not set: ${warnings.join(', ')}`);
    logger.warn('Using default values for optional variables');
  }

  logger.info('Environment validation passed');
}

/**
 * Validates API request parameters
 * @param {Object} params - Parameters to validate
 * @param {Object} schema - Joi schema for validation
 * @returns {Object} Validated parameters
 * @throws {Error} If validation fails
 */
function validateRequest(params, schema) {
  const { error, value } = schema.validate(params, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const validationError = new Error('Validation failed');
    validationError.details = error.details;
    validationError.statusCode = 400;
    throw validationError;
  }

  return value;
}

/**
 * Sanitizes input to prevent XSS and injection attacks
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') {
    return input;
  }

  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/['"]/g, '') // Remove quotes
    .replace(/[;]/g, '') // Remove semicolons
    .trim();
}

/**
 * Validates IP address format
 * @param {string} ip - IP address to validate
 * @returns {boolean} True if valid IP address
 */
function isValidIP(ip) {
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
  
  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

/**
 * Validates MAC address format
 * @param {string} mac - MAC address to validate
 * @returns {boolean} True if valid MAC address
 */
function isValidMAC(mac) {
  const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
  return macRegex.test(mac);
}

/**
 * Validates port number
 * @param {number} port - Port number to validate
 * @returns {boolean} True if valid port number
 */
function isValidPort(port) {
  const portNum = parseInt(port, 10);
  return portNum >= 1 && portNum <= 65535;
}

module.exports = {
  validateEnvironment,
  validateRequest,
  sanitizeInput,
  isValidIP,
  isValidMAC,
  isValidPort
};
