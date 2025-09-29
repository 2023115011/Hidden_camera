// Additional methods to complete the HiddenCameraFinder class

// Enhanced error handling for camera operations
HiddenCameraFinder.prototype.handleCameraError = function(error) {
  console.error('Camera error:', error);
  this.showError('Camera access failed: ' + error.message);
  this.cameraStream = null;
  this.detectionInterval && clearInterval(this.detectionInterval);
  this.detectionInterval = null;
};

// Enhanced permission checking
HiddenCameraFinder.prototype.checkAllPermissions = function() {
  const permissions = ['camera', 'location', 'bluetooth'];
  const granted = permissions.filter(perm => this.permissions[perm]);
  const denied = permissions.filter(perm => !this.permissions[perm]);

  if (granted.length === permissions.length) {
    this.showSuccess('All permissions granted!');
    this.completePermissions();
  } else if (denied.length > 0) {
    this.showWarning(`Permissions needed: ${denied.join(', ')}`);
  }
};

// Enhanced scan validation
HiddenCameraFinder.prototype.validateScanPrerequisites = function() {
  const missing = [];
  if (!this.permissions.camera) missing.push('Camera');
  if (!this.permissions.location) missing.push('Location');
  if (!this.permissions.bluetooth) missing.push('Bluetooth');

  if (missing.length > 0) {
    this.showError(`Missing permissions: ${missing.join(', ')}`);
    return false;
  }

  if (!this.opencvLoaded) {
    this.showWarning('OpenCV not loaded yet. Camera detection may not work properly.');
  }

  return true;
};

// Enhanced results processing
HiddenCameraFinder.prototype.processScanResults = function(data) {
  try {
    // Validate data structure
    if (!data || !data.devices) {
      throw new Error('Invalid scan results format');
    }

    // Process and enrich device data
    data.devices = data.devices.map(device => ({
      ...device,
      detectedAt: device.detectedAt || new Date().toISOString(),
      riskLevel: device.riskLevel || this.calculateRiskLevel(device),
      confidence: device.confidence || 0.5
    }));

    return data;
  } catch (error) {
    console.error('Error processing scan results:', error);
    this.showError('Failed to process scan results');
    return null;
  }
};

// Risk level calculation
HiddenCameraFinder.prototype.calculateRiskLevel = function(device) {
  let riskScore = 0;

  // High risk indicators
  if (device.type && device.type.toLowerCase().includes('camera')) riskScore += 3;
  if (device.scanMethod === 'camera_detection') riskScore += 2;
  if (device.isActive === true) riskScore += 1;

  // Medium risk indicators
  if (device.scanMethod === 'network_discovery') riskScore += 1;
  if (device.confidence > 0.8) riskScore += 1;

  // Low risk indicators
  if (device.scanMethod === 'bluetooth_discovery') riskScore += 0.5;

  if (riskScore >= 3) return 'high';
  if (riskScore >= 1.5) return 'medium';
  return 'low';
};

// Enhanced export with validation
HiddenCameraFinder.prototype.validateExportData = function(data) {
  if (!data || !Array.isArray(data.devices)) {
    throw new Error('Invalid data format for export');
  }

  if (data.devices.length === 0) {
    throw new Error('No data to export');
  }

  return true;
};

// Cleanup method for memory management
HiddenCameraFinder.prototype.cleanup = function() {
  // Stop camera stream
  if (this.cameraStream) {
    this.cameraStream.getTracks().forEach(track => track.stop());
    this.cameraStream = null;
  }

  // Clear intervals
  if (this.detectionInterval) {
    clearInterval(this.detectionInterval);
    this.detectionInterval = null;
  }

  if (this.statusPollingInterval) {
    clearInterval(this.statusPollingInterval);
    this.statusPollingInterval = null;
  }

  // Clear captured images to free memory
  this.capturedImages = [];

  // Reset scan state
  this.scanStatus = 'idle';
  this.scanResults = null;
};

// Enhanced initialization with error handling
HiddenCameraFinder.prototype.initializeWithErrorHandling = function() {
  try {
    this.bindEvents();
    this.loadComponents();
    this.loadOpenCV();
    this.checkServerStatus();
    this.showLegalNotice();
  } catch (error) {
    console.error('Initialization error:', error);
    this.showError('Failed to initialize application');
  }
};

// Performance monitoring
HiddenCameraFinder.prototype.startPerformanceMonitoring = function() {
  this.performanceData = {
    startTime: Date.now(),
    scansPerformed: 0,
    averageScanTime: 0,
    errorsEncountered: 0
  };
};

HiddenCameraFinder.prototype.recordScanPerformance = function(scanTime) {
  this.performanceData.scansPerformed++;
  this.performanceData.averageScanTime =
    (this.performanceData.averageScanTime * (this.performanceData.scansPerformed - 1) + scanTime) /
    this.performanceData.scansPerformed;
};

HiddenCameraFinder.prototype.recordError = function() {
  this.performanceData.errorsEncountered++;
};

// Accessibility improvements
HiddenCameraFinder.prototype.improveAccessibility = function() {
  // Add ARIA labels and roles
  document.querySelectorAll('button').forEach(button => {
    if (!button.getAttribute('aria-label') && button.textContent) {
      button.setAttribute('aria-label', button.textContent.trim());
    }
  });

  // Add focus management
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // Close modals or cancel operations
      const modal = document.querySelector('.legal-notice-modal:not(.hidden)');
      if (modal) {
        modal.classList.add('hidden');
      }
    }
  });
};

// Add these methods to the prototype
HiddenCameraFinder.prototype.handleCameraError = HiddenCameraFinder.prototype.handleCameraError;
HiddenCameraFinder.prototype.checkAllPermissions = HiddenCameraFinder.prototype.checkAllPermissions;
HiddenCameraFinder.prototype.validateScanPrerequisites = HiddenCameraFinder.prototype.validateScanPrerequisites;
HiddenCameraFinder.prototype.processScanResults = HiddenCameraFinder.prototype.processScanResults;
HiddenCameraFinder.prototype.calculateRiskLevel = HiddenCameraFinder.prototype.calculateRiskLevel;
HiddenCameraFinder.prototype.validateExportData = HiddenCameraFinder.prototype.validateExportData;
HiddenCameraFinder.prototype.cleanup = HiddenCameraFinder.prototype.cleanup;
HiddenCameraFinder.prototype.initializeWithErrorHandling = HiddenCameraFinder.prototype.initializeWithErrorHandling;
HiddenCameraFinder.prototype.startPerformanceMonitoring = HiddenCameraFinder.prototype.startPerformanceMonitoring;
HiddenCameraFinder.prototype.recordScanPerformance = HiddenCameraFinder.prototype.recordScanPerformance;
HiddenCameraFinder.prototype.recordError = HiddenCameraFinder.prototype.recordError;
HiddenCameraFinder.prototype.improveAccessibility = HiddenCameraFinder.prototype.improveAccessibility;
