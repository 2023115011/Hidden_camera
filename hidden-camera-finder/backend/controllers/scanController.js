const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');
const { validateRequest, sanitizeInput } = require('../utils/validation');
const NetworkScanner = require('../utils/networkScanner');
const BluetoothScanner = require('../utils/bluetoothScanner');

let scanResults = null;
let scanStatus = 'idle'; // idle, scanning, completed, error
let scanHistory = []; // Store scan history

const networkScanner = new NetworkScanner();
const bluetoothScanner = new BluetoothScanner();

/**
 * Perform network scan using real network discovery
 * @param {Object} options - Scan options
 * @returns {Promise<Object>} Scan results with metadata
 */
async function performNetworkScan(options = {}) {
  const startTime = Date.now();
  const scanId = uuidv4();
  
  logger.info(`Starting network scan ${scanId}`, { scanId, options });
  
  try {
    const devices = await networkScanner.scanLocalNetwork(options.subnet);
    
    const enrichedDevices = devices.map(device => ({
      ...device,
      scanId,
      detectedAt: new Date().toISOString(),
      name: device.name || `Device at ${device.ip}`,
      location: 'Local Network',
      isActive: true,
      manufacturer: 'Unknown'
    }));

    const endTime = Date.now();
    const duration = endTime - startTime;

    logger.info(`Network scan completed. Found ${enrichedDevices.length} devices.`, { scanId, duration });

    return {
      scanId,
      devices: enrichedDevices,
      metadata: {
        scanDuration: duration,
        totalDevicesScanned: 256, // Typical /24 subnet
        devicesFound: enrichedDevices.length,
        detectionRate: enrichedDevices.length > 0 ? ((enrichedDevices.length / 256) * 100).toFixed(2) : 0,
        scanMethod: 'network_discovery',
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    logger.error(`Network scan ${scanId} failed:`, error);
    throw error;
  }
}

/**
 * Perform Bluetooth scan using real BLE discovery
 * @param {Object} options - Scan options
 * @returns {Promise<Object>} Scan results with metadata
 */
async function performBluetoothScan(options = {}) {
  const startTime = Date.now();
  const scanId = uuidv4();
  const duration = options.duration || 10000;
  
  logger.info(`Starting Bluetooth scan ${scanId}`, { scanId, duration });
  
  try {
    const devices = await bluetoothScanner.scanBluetooth(duration);
    
    const enrichedDevices = devices.map(device => ({
      ...device,
      scanId,
      detectedAt: new Date().toISOString(),
      location: 'Bluetooth Range',
      isActive: true,
      manufacturer: 'Unknown',
      ip: null,
      ports: []
    }));

    const endTime = Date.now();
    const durationTotal = endTime - startTime;

    logger.info(`Bluetooth scan completed. Found ${enrichedDevices.length} devices.`, { scanId, durationTotal });

    return {
      scanId,
      devices: enrichedDevices,
      metadata: {
        scanDuration: durationTotal,
        totalDevicesScanned: 'N/A', // Bluetooth doesn't have fixed count
        devicesFound: enrichedDevices.length,
        detectionRate: enrichedDevices.length > 0 ? 'Variable' : 0,
        scanMethod: 'bluetooth_discovery',
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    logger.error(`Bluetooth scan ${scanId} failed:`, error);
    throw error;
  }
}

/**
 * Perform combined scan (network + bluetooth)
 * @param {Object} options - Scan options
 * @returns {Promise<Object>} Combined scan results
 */
async function performCombinedScan(options = {}) {
  const startTime = Date.now();
  const scanId = uuidv4();
  
  logger.info(`Starting combined scan ${scanId}`, { scanId, options });
  
  try {
    // Run scans in parallel
    const [networkResults, bluetoothResults] = await Promise.allSettled([
      performNetworkScan(options),
      performBluetoothScan(options)
    ]);

    let allDevices = [];
    let metadata = {
      scanId,
      timestamp: new Date().toISOString(),
      totalDevicesScanned: 0,
      devicesFound: 0,
      scanMethods: []
    };

    if (networkResults.status === 'fulfilled') {
      allDevices = [...allDevices, ...networkResults.value.devices];
      metadata.totalDevicesScanned += parseInt(networkResults.value.metadata.totalDevicesScanned) || 0;
      metadata.devicesFound += networkResults.value.devices.length;
      metadata.scanMethods.push('network_discovery');
    } else {
      logger.error('Network scan failed in combined scan:', networkResults.reason);
    }

    if (bluetoothResults.status === 'fulfilled') {
      allDevices = [...allDevices, ...bluetoothResults.value.devices];
      metadata.devicesFound += bluetoothResults.value.devices.length;
      metadata.scanMethods.push('bluetooth_discovery');
    } else {
      logger.error('Bluetooth scan failed in combined scan:', bluetoothResults.reason);
    }

    // Deduplicate by MAC/IP
    allDevices = this.deduplicateDevices(allDevices);

    const endTime = Date.now();
    const duration = endTime - startTime;

    metadata.scanDuration = duration;
    metadata.detectionRate = allDevices.length > 0 ? ((allDevices.length / metadata.totalDevicesScanned) * 100).toFixed(2) : 0;

    logger.info(`Combined scan completed. Found ${allDevices.length} unique devices.`, { scanId, duration });

    return {
      scanId,
      devices: allDevices,
      metadata
    };
  } catch (error) {
    logger.error(`Combined scan ${scanId} failed:`, error);
    throw error;
  }
}

function deduplicateDevices(devices) {
  const seen = new Set();
  return devices.filter(device => {
    const key = device.mac || device.ip || device.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Perform a camera scan
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
async function performScan(req, res, next) {
  const startTime = Date.now();
  const scanType = sanitizeInput(req.query.type) || 'combined';

  try {
    // Validate request parameters
    const options = {
      riskLevel: sanitizeInput(req.query.riskLevel),
      deviceType: sanitizeInput(req.query.deviceType),
      subnet: sanitizeInput(req.query.subnet),
      duration: parseInt(req.query.duration) || 10000
    };

    // Check if scan is already in progress
    if (scanStatus === 'scanning') {
      return res.status(409).json({
        success: false,
        error: 'Scan In Progress',
        message: 'A scan is already in progress. Please wait for it to complete.'
      });
    }

    logger.info(`Starting ${scanType} scan...`, { requestId: req.id, options, scanType });
    scanStatus = 'scanning';

    // Emit scan start event
    if (global.io) {
      global.io.emit('scan:start', {
        scanType,
        timestamp: new Date().toISOString(),
        options
      });
    }

    let results;
    switch (scanType) {
      case 'network':
        results = await performNetworkScan(options);
        break;
      case 'bluetooth':
        results = await performBluetoothScan(options);
        break;
      case 'combined':
      default:
        results = await performCombinedScan(options);
        break;
    }

    scanResults = {
      ...results,
      timestamp: new Date().toISOString(),
      totalFound: results.devices.length,
      scanType
    };

    // Add to scan history
    scanHistory.unshift({
      scanId: results.scanId,
      timestamp: scanResults.timestamp,
      devicesFound: results.devices.length,
      duration: results.metadata.scanDuration,
      scanType
    });

    // Keep only last 10 scans in history
    if (scanHistory.length > 10) {
      scanHistory = scanHistory.slice(0, 10);
    }

    scanStatus = 'completed';

    const duration = Date.now() - startTime;
    logger.info(`${scanType} scan completed. Found ${results.devices.length} potential devices.`, {
      scanId: results.scanId,
      duration,
      requestId: req.id,
      scanType
    });

    // Emit scan complete event
    if (global.io) {
      global.io.emit('scan:complete', {
        scanId: results.scanId,
        devicesFound: results.devices.length,
        duration,
        scanType,
        timestamp: new Date().toISOString()
      });
    }

    res.status(200).json({
      success: true,
      message: `${scanType} scan completed successfully`,
      data: scanResults
    });
  } catch (error) {
    scanStatus = 'error';
    const duration = Date.now() - startTime;

    logger.error('Scan failed:', {
      error: error.message,
      stack: error.stack,
      duration,
      requestId: req.id,
      scanType
    });

    // Emit scan error event
    if (global.io) {
      global.io.emit('scan:error', {
        error: error.message,
        scanType,
        duration,
        timestamp: new Date().toISOString()
      });
    }

    next(error);
  }
}

/**
 * Get the results of the last scan
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function getScanResults(req, res, next) {
  try {
    if (!scanResults) {
      return res.status(404).json({
        success: false,
        message: 'No scan results available. Please perform a scan first.'
      });
    }

    // Filter results if query parameters are provided
    let filteredResults = { ...scanResults };
    
    if (req.query.riskLevel) {
      const riskLevel = sanitizeInput(req.query.riskLevel);
      filteredResults.devices = scanResults.devices.filter(device => 
        device.riskLevel === riskLevel
      );
    }

    if (req.query.deviceType) {
      const deviceType = sanitizeInput(req.query.deviceType);
      filteredResults.devices = filteredResults.devices.filter(device => 
        device.type === deviceType
      );
    }

    if (req.query.scanMethod) {
      const scanMethod = sanitizeInput(req.query.scanMethod);
      filteredResults.devices = filteredResults.devices.filter(device => 
        device.scanMethod === scanMethod
      );
    }

    if (req.query.minConfidence) {
      const minConfidence = parseFloat(req.query.minConfidence);
      filteredResults.devices = filteredResults.devices.filter(device => 
        device.confidence >= minConfidence
      );
    }

    res.status(200).json({
      success: true,
      data: filteredResults,
      filters: {
        riskLevel: req.query.riskLevel,
        deviceType: req.query.deviceType,
        scanMethod: req.query.scanMethod,
        minConfidence: req.query.minConfidence
      }
    });
  } catch (error) {
    logger.error('Error retrieving scan results:', error);
    next(error);
  }
}

/**
 * Get the current scan status
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function getScanStatus(req, res, next) {
  try {
    res.status(200).json({
      success: true,
      status: scanStatus,
      lastScan: scanResults ? scanResults.timestamp : null,
      scanHistory: scanHistory.slice(0, 5) // Return last 5 scans
    });
  } catch (error) {
    logger.error('Error retrieving scan status:', error);
    next(error);
  }
}

/**
 * Get scan history
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function getScanHistory(req, res, next) {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;
    
    const paginatedHistory = scanHistory.slice(offset, offset + limit);
    
    res.status(200).json({
      success: true,
      data: {
        scans: paginatedHistory,
        total: scanHistory.length,
        limit,
        offset,
        hasMore: offset + limit < scanHistory.length
      }
    });
  } catch (error) {
    logger.error('Error retrieving scan history:', error);
    next(error);
  }
}

/**
 * Get device statistics
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function getDeviceStats(req, res, next) {
  try {
    if (!scanResults) {
      return res.status(404).json({
        success: false,
        message: 'No scan results available. Please perform a scan first.'
      });
    }

    const devices = scanResults.devices;
    const stats = {
      total: devices.length,
      scanType: scanResults.scanType || 'unknown',
      byRiskLevel: {
        high: devices.filter(d => d.riskLevel === 'high').length,
        medium: devices.filter(d => d.riskLevel === 'medium').length,
        low: devices.filter(d => d.riskLevel === 'low').length
      },
      byType: {},
      byScanMethod: {},
      byStatus: {
        active: devices.filter(d => d.isActive).length,
        inactive: devices.filter(d => !d.isActive).length
      },
      averageConfidence: devices.length > 0 ? 
        (devices.reduce((sum, d) => sum + d.confidence, 0) / devices.length).toFixed(2) : 0,
      averageRSSI: devices.filter(d => d.rssi).length > 0 ? 
        (devices.reduce((sum, d) => sum + (d.rssi || 0), 0) / devices.filter(d => d.rssi).length).toFixed(2) : null
    };

    // Calculate device type distribution
    devices.forEach(device => {
      stats.byType[device.type] = (stats.byType[device.type] || 0) + 1;
      stats.byScanMethod[device.scanMethod] = (stats.byScanMethod[device.scanMethod] || 0) + 1;
    });

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Error retrieving device statistics:', error);
    next(error);
  }
}

/**
 * Export scan results
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function exportScanResults(req, res, next) {
  try {
    if (!scanResults) {
      return res.status(404).json({
        success: false,
        message: 'No scan results available to export.'
      });
    }

    const format = req.query.format || 'json';
    const timestamp = new Date().toISOString().split('T')[0];
    const scanType = scanResults.scanType || 'scan';
    
    if (format === 'csv') {
      // Enhanced CSV with more fields for real scans
      const csvHeaders = 'Name,Type,Location,IP,MAC,Risk Level,Status,Manufacturer,Confidence,Scan Method,RSSI,Services,Ports,Detected At';
      const csvRows = scanResults.devices.map(device => 
        `"${device.name || 'Unknown'}","${device.type}","${device.location}","${device.ip || 'N/A'}","${device.mac || 'N/A'}","${device.riskLevel}","${device.isActive ? 'Active' : 'Inactive'}","${device.manufacturer || 'Unknown'}","${(device.confidence * 100).toFixed(1)}%","${device.scanMethod}","${device.rssi || 'N/A'}","${(device.services || []).join('; ')}","${(device.ports || []).join(', ')}","${device.detectedAt}"`
      );
      
      const csvContent = [csvHeaders, ...csvRows].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="hidden-camera-${scanType}-${timestamp}.csv"`);
      res.send(csvContent);
    } else {
      // Default JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="hidden-camera-${scanType}-${timestamp}.json"`);
      res.json({
        ...scanResults,
        export: {
          format: 'json',
          timestamp: new Date().toISOString(),
          exporter: 'Hidden Camera Finder API'
        }
      });
    }
  } catch (error) {
    logger.error('Error exporting scan results:', error);
    next(error);
  }
}

/**
 * Clear scan results
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function clearScanResults(req, res, next) {
  try {
    scanResults = null;
    scanStatus = 'idle';
    scanHistory = [];
    
    logger.info('Scan results and history cleared', { requestId: req.id });
    
    res.status(200).json({
      success: true,
      message: 'Scan results and history cleared successfully'
    });
  } catch (error) {
    logger.error('Error clearing scan results:', error);
    next(error);
  }
}

module.exports = {
  performScan,
  getScanResults,
  getScanStatus,
  getScanHistory,
  getDeviceStats,
  exportScanResults,
  clearScanResults,
  performNetworkScan,
  performBluetoothScan,
  performCombinedScan
};
