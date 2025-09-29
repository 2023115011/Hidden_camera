const logger = require('./logger');

/**
 * Risk assessment utility for devices
 * Uses ML-like scoring based on device characteristics
 */
class RiskAssessment {
  constructor() {
    // Risk weights for different factors
    this.weights = {
      deviceType: {
        camera: 0.8,
        microphone: 0.7,
        router: 0.3,
        phone: 0.2,
        computer: 0.1,
        unknown: 0.5
      },
      vendor: {
        suspicious: 0.9, // Known surveillance vendors
        unknown: 0.6,
        trusted: 0.1
      },
      detectionMethod: {
        bluetooth: 0.4, // Bluetooth devices might be hidden
        network: 0.3,
        wifi: 0.5
      },
      metadata: {
        hasCamera: 0.6,
        hasMicrophone: 0.5,
        encrypted: -0.2, // Encrypted might be less suspicious
        openPorts: 0.3
      },
      behavioral: {
        frequentReconnection: 0.4,
        unusualTiming: 0.3,
        dataTransmission: 0.5
      }
    };

    // Suspicious vendors list (can be expanded)
    this.suspiciousVendors = [
      'hikvision', 'dahua', 'axis', 'bosch', 'panasonic',
      'samsung', 'xiaomi', 'unknown', 'generic'
    ];

    // Trusted vendors
    this.trustedVendors = [
      'apple', 'google', 'microsoft', 'cisco', 'netgear',
      'tp-link', 'asus', 'd-link'
    ];
  }

  /**
   * Calculate risk score for a device
   * @param {Object} device - Device object with properties
   * @returns {Object} Risk assessment result
   */
  assessRisk(device) {
    try {
      let score = 0;
      let factors = [];

      // Device type risk
      const deviceTypeRisk = this.weights.deviceType[device.deviceType] || this.weights.deviceType.unknown;
      score += deviceTypeRisk * 0.3; // 30% weight
      factors.push({
        factor: 'deviceType',
        value: device.deviceType,
        risk: deviceTypeRisk,
        weight: 0.3
      });

      // Vendor risk
      const vendorRisk = this.getVendorRisk(device.vendor);
      score += vendorRisk * 0.25; // 25% weight
      factors.push({
        factor: 'vendor',
        value: device.vendor,
        risk: vendorRisk,
        weight: 0.25
      });

      // Detection method risk
      const detectionRisk = this.weights.detectionMethod[device.detectionMethod] || 0.5;
      score += detectionRisk * 0.2; // 20% weight
      factors.push({
        factor: 'detectionMethod',
        value: device.detectionMethod,
        risk: detectionRisk,
        weight: 0.2
      });

      // Metadata analysis
      const metadataRisk = this.analyzeMetadata(device.metadata);
      score += metadataRisk * 0.15; // 15% weight
      factors.push({
        factor: 'metadata',
        value: Object.keys(device.metadata).length,
        risk: metadataRisk,
        weight: 0.15
      });

      // Behavioral analysis (if available)
      const behavioralRisk = this.analyzeBehavioral(device);
      score += behavioralRisk * 0.1; // 10% weight
      factors.push({
        factor: 'behavioral',
        value: 'analysis',
        risk: behavioralRisk,
        weight: 0.1
      });

      // Normalize score to 0-1 range
      score = Math.max(0, Math.min(1, score));

      // Determine risk level
      let riskLevel;
      if (score >= 0.7) {
        riskLevel = 'high';
      } else if (score >= 0.4) {
        riskLevel = 'medium';
      } else {
        riskLevel = 'low';
      }

      const result = {
        score: Math.round(score * 100) / 100, // Round to 2 decimal places
        level: riskLevel,
        factors,
        recommendations: this.getRecommendations(riskLevel, device)
      };

      logger.debug('Risk assessment completed', {
        deviceId: device.id,
        score: result.score,
        level: result.level
      });

      return result;

    } catch (error) {
      logger.error('Error in risk assessment', {
        error: error.message,
        deviceId: device.id
      });

      // Return default low risk on error
      return {
        score: 0.1,
        level: 'low',
        factors: [],
        recommendations: ['Unable to assess risk due to error']
      };
    }
  }

  /**
   * Get vendor risk score
   * @param {string} vendor - Device vendor
   * @returns {number} Risk score
   */
  getVendorRisk(vendor) {
    if (!vendor) return this.weights.vendor.unknown;

    const vendorLower = vendor.toLowerCase();

    if (this.suspiciousVendors.some(susp => vendorLower.includes(susp))) {
      return this.weights.vendor.suspicious;
    }

    if (this.trustedVendors.some(trust => vendorLower.includes(trust))) {
      return this.weights.vendor.trusted;
    }

    return this.weights.vendor.unknown;
  }

  /**
   * Analyze device metadata for risk
   * @param {Object} metadata - Device metadata
   * @returns {number} Risk score
   */
  analyzeMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') return 0.5;

    let risk = 0;

    // Check for camera/microphone capabilities
    if (metadata.hasCamera) risk += this.weights.metadata.hasCamera;
    if (metadata.hasMicrophone) risk += this.weights.metadata.hasMicrophone;

    // Check encryption
    if (metadata.encrypted) risk += this.weights.metadata.encrypted;

    // Check open ports (more ports = higher risk)
    if (metadata.openPorts && metadata.openPorts.length > 5) {
      risk += this.weights.metadata.openPorts;
    }

    return Math.max(0, Math.min(1, risk));
  }

  /**
   * Analyze behavioral patterns
   * @param {Object} device - Device object
   * @returns {number} Risk score
   */
  analyzeBehavioral(device) {
    let risk = 0;

    // Check if device reconnects frequently (might be trying to hide)
    if (device.metadata && device.metadata.reconnectionCount > 10) {
      risk += this.weights.behavioral.frequentReconnection;
    }

    // Check unusual timing (active at odd hours)
    const lastSeen = new Date(device.lastSeen);
    const hour = lastSeen.getHours();
    if (hour >= 2 && hour <= 5) { // 2 AM to 5 AM
      risk += this.weights.behavioral.unusualTiming;
    }

    // Check data transmission patterns
    if (device.metadata && device.metadata.dataTransferred > 1000000) { // 1MB+
      risk += this.weights.behavioral.dataTransmission;
    }

    return Math.max(0, Math.min(1, risk));
  }

  /**
   * Get recommendations based on risk level
   * @param {string} riskLevel - Risk level
   * @param {Object} device - Device object
   * @returns {string[]} Recommendations
   */
  getRecommendations(riskLevel, device) {
    const recommendations = [];

    switch (riskLevel) {
      case 'high':
        recommendations.push('Immediate investigation recommended');
        recommendations.push('Consider disconnecting the device');
        recommendations.push('Check physical surroundings for hidden cameras');
        if (device.deviceType === 'camera') {
          recommendations.push('Verify if this camera is authorized');
        }
        break;

      case 'medium':
        recommendations.push('Monitor this device closely');
        recommendations.push('Check device documentation');
        recommendations.push('Verify device purpose and location');
        break;

      case 'low':
        recommendations.push('Device appears safe');
        recommendations.push('Continue regular monitoring');
        break;
    }

    return recommendations;
  }

  /**
   * Batch assess multiple devices
   * @param {Array} devices - Array of device objects
   * @returns {Array} Array of risk assessments
   */
  assessBatch(devices) {
    return devices.map(device => ({
      deviceId: device.id,
      assessment: this.assessRisk(device)
    }));
  }
}

module.exports = new RiskAssessment();
