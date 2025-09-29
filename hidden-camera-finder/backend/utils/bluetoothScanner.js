const noble = require('noble');
const logger = require('./logger');

class BluetoothScanner {
  constructor() {
    this.isScanning = false;
    this.devices = new Map(); // MAC -> device info
    this.cameraKeywords = ['camera', 'spy', 'hidden', 'surveillance', 'monitor', 'webcam'];
    this.suspiciousServices = ['180f', '181a']; // Battery service, Device Information (common in IoT)
  }

  async scanBluetooth(duration = 10000) { // Default 10 seconds
    if (this.isScanning) {
      throw new Error('Bluetooth scan already in progress');
    }

    logger.info('Starting Bluetooth/BLE scan for duration:', duration);

    return new Promise((resolve, reject) => {
      this.isScanning = true;
      this.devices.clear();

      // Start scanning
      noble.on('stateChange', (state) => {
        if (state === 'poweredOn') {
          noble.startScanning([], true); // Allow duplicates
        } else {
          noble.stopScanning();
          this.isScanning = false;
          resolve(this.processDevices());
        }
      });

      noble.on('discover', (peripheral) => {
        const mac = peripheral.address || peripheral.uuid;
        const rssi = peripheral.rssi;
        const advertisement = peripheral.advertisement;
        const services = peripheral.advertisement.serviceUuids || [];

        // Check if camera-like
        const isSuspicious = this.isCameraLike(peripheral, services);

        if (isSuspicious) {
          if (!this.devices.has(mac)) {
            this.devices.set(mac, {
              mac: mac,
              name: advertisement.localName || 'Unknown',
              rssi: rssi,
              services: services,
              manufacturerData: advertisement.manufacturerData ? advertisement.manufacturerData.toString('hex') : null,
              isConnectable: advertisement.isConnectable || false,
              type: 'Bluetooth Device',
              riskLevel: this.assessRisk(peripheral, services),
              confidence: Math.abs(rssi) > 70 ? 0.8 : 0.5, // Closer = higher confidence
              scanMethod: 'bluetooth_scan',
              detectedAt: new Date().toISOString()
            });
          } else {
            // Update RSSI for existing
            const existing = this.devices.get(mac);
            existing.rssi = rssi;
            existing.seenCount = (existing.seenCount || 0) + 1;
          }
        }
      });

      // Stop after duration
      setTimeout(() => {
        noble.stopScanning();
        this.isScanning = false;
        resolve(this.processDevices());
      }, duration);
    });
  }

  isCameraLike(peripheral, services) {
    const name = (peripheral.advertisement.localName || '').toLowerCase();
    const hasSuspiciousService = services.some(s => this.suspiciousServices.includes(s.toLowerCase()));
    const hasKeyword = this.cameraKeywords.some(keyword => name.includes(keyword));

    return hasKeyword || hasSuspiciousService || name.includes('device') || name.includes('monitor');
  }

  assessRisk(peripheral, services) {
    const name = (peripheral.advertisement.localName || '').toLowerCase();
    const rssi = peripheral.rssi || 0;

    if (this.cameraKeywords.some(keyword => name.includes(keyword))) {
      return 'high';
    }
    if (services.length > 0 && rssi < -50) { // Strong signal, multiple services
      return 'medium';
    }
    return 'low';
  }

  processDevices() {
    const deviceArray = Array.from(this.devices.values());
    logger.info(`Bluetooth scan completed. Found ${deviceArray.length} suspicious devices.`);
    return deviceArray;
  }

  stopScan() {
    if (this.isScanning) {
      noble.stopScanning();
      this.isScanning = false;
    }
  }
}

module.exports = BluetoothScanner;
