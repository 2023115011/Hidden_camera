const fs = require('fs').promises;
const path = require('path');
const config = require('../config/config');
const logger = require('../utils/logger');

class Device {
  constructor(data) {
    this.id = data.id || this.generateId();
    this.name = data.name || '';
    this.macAddress = data.macAddress || '';
    this.ipAddress = data.ipAddress || '';
    this.deviceType = data.deviceType || 'unknown'; // camera, router, phone, etc.
    this.vendor = data.vendor || '';
    this.riskLevel = data.riskLevel || 'low'; // low, medium, high
    this.riskScore = data.riskScore || 0;
    this.detectionMethod = data.detectionMethod || ''; // bluetooth, network, wifi
    this.lastSeen = data.lastSeen || new Date().toISOString();
    this.firstSeen = data.firstSeen || new Date().toISOString();
    this.location = data.location || null; // { latitude, longitude } if available
    this.metadata = data.metadata || {};
    this.isHidden = data.isHidden !== undefined ? data.isHidden : false;
    this.userId = data.userId || null; // Associated user if authenticated
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      macAddress: this.macAddress,
      ipAddress: this.ipAddress,
      deviceType: this.deviceType,
      vendor: this.vendor,
      riskLevel: this.riskLevel,
      riskScore: this.riskScore,
      detectionMethod: this.detectionMethod,
      lastSeen: this.lastSeen,
      firstSeen: this.firstSeen,
      location: this.location,
      metadata: this.metadata,
      isHidden: this.isHidden,
      userId: this.userId
    };
  }

  // Static methods for data persistence
  static async findAll() {
    try {
      const dataPath = config.database.url;
      const data = await fs.readFile(dataPath, 'utf8');
      const devices = JSON.parse(data);
      return devices.map(device => new Device(device));
    } catch (error) {
      logger.error('Error reading devices data', { error: error.message });
      return [];
    }
  }

  static async findById(id) {
    const devices = await this.findAll();
    return devices.find(device => device.id === id) || null;
  }

  static async findByUserId(userId) {
    const devices = await this.findAll();
    return devices.filter(device => device.userId === userId);
  }

  static async findByMacAddress(macAddress) {
    const devices = await this.findAll();
    return devices.find(device => device.macAddress.toLowerCase() === macAddress.toLowerCase()) || null;
  }

  static async save(device) {
    try {
      const devices = await this.findAll();
      const existingIndex = devices.findIndex(d => d.id === device.id);

      if (existingIndex >= 0) {
        devices[existingIndex] = device;
      } else {
        devices.push(device);
      }

      const dataPath = config.database.url;
      await fs.writeFile(dataPath, JSON.stringify(devices, null, 2));
      logger.info('Device saved successfully', { deviceId: device.id });
      return device;
    } catch (error) {
      logger.error('Error saving device', { error: error.message, deviceId: device.id });
      throw error;
    }
  }

  static async delete(id) {
    try {
      const devices = await this.findAll();
      const filteredDevices = devices.filter(device => device.id !== id);

      if (filteredDevices.length === devices.length) {
        return false; // Device not found
      }

      const dataPath = config.database.url;
      await fs.writeFile(dataPath, JSON.stringify(filteredDevices, null, 2));
      logger.info('Device deleted successfully', { deviceId: id });
      return true;
    } catch (error) {
      logger.error('Error deleting device', { error: error.message, deviceId: id });
      throw error;
    }
  }

  // Instance methods
  async save() {
    return Device.save(this);
  }

  async delete() {
    return Device.delete(this.id);
  }

  updateLastSeen() {
    this.lastSeen = new Date().toISOString();
  }

  // Validation methods
  validate() {
    const errors = [];

    if (!this.macAddress && !this.ipAddress) {
      errors.push('Either MAC address or IP address is required');
    }

    if (this.macAddress && !this.isValidMacAddress(this.macAddress)) {
      errors.push('Invalid MAC address format');
    }

    if (this.ipAddress && !this.isValidIpAddress(this.ipAddress)) {
      errors.push('Invalid IP address format');
    }

    if (!['low', 'medium', 'high'].includes(this.riskLevel)) {
      errors.push('Risk level must be low, medium, or high');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  isValidMacAddress(mac) {
    const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    return macRegex.test(mac);
  }

  isValidIpAddress(ip) {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  }
}

module.exports = Device;
