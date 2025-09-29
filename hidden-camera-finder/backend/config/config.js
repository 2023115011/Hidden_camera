const path = require('path');

const config = {
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    allowedOrigins: process.env.ALLOWED_ORIGINS ?
      process.env.ALLOWED_ORIGINS.split(',') :
      ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:8080', 'http://127.0.0.1:8080']
  },

  // Database configuration (for future use)
  database: {
    type: process.env.DB_TYPE || 'json', // json, mongodb, postgresql
    url: process.env.DATABASE_URL || path.join(__dirname, '../data/devices.json'),
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true
    }
  },

  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  // Security configuration
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
    rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX) || 100,
    rateLimitWindowMs: 15 * 60 * 1000 // 15 minutes
  },

  // Scanning configuration
  scanning: {
    timeout: parseInt(process.env.SCAN_TIMEOUT) || 30000, // 30 seconds
    maxConcurrentScans: parseInt(process.env.MAX_CONCURRENT_SCANS) || 5,
    bluetoothTimeout: parseInt(process.env.BLUETOOTH_TIMEOUT) || 10000,
    networkTimeout: parseInt(process.env.NETWORK_TIMEOUT) || 20000
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || path.join(__dirname, '../logs/app.log'),
    errorFile: process.env.ERROR_LOG_FILE || path.join(__dirname, '../logs/error.log')
  },

  // API configuration
  api: {
    version: '1.0.0',
    prefix: '/api'
  }
};

module.exports = config;
