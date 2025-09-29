// Hidden Camera Finder - Professional Frontend Application

class HiddenCameraFinder {
  constructor() {
    this.apiBaseUrl = 'http://localhost:3000/api';
    this.scanResults = null;
    this.scanStatus = 'idle';
    this.scanHistory = [];
    this.deviceStats = null;
    this.retryCount = 0;
    this.maxRetries = 3;
    this.statusPollingInterval = null;
    this.currentFilters = {
      riskLevel: '',
      deviceType: '',
      minConfidence: '',
      scanMethod: ''
    };
    this.currentScanType = 'combined';
    this.permissions = {
      camera: false,
      location: false,
      bluetooth: false
    };
    this.cameraStream = null;
    this.opencvLoaded = false;
    this.detectionInterval = null;
    this.capturedImages = [];

    this.init();
  }

  init() {
    this.bindEvents();
    this.loadComponents();
    this.showLegalNotice();
    this.loadOpenCV();
  }

  bindEvents() {
    // Legal notice
    const acceptLegal = document.getElementById('accept-legal');
    acceptLegal.addEventListener('click', () => this.acceptLegal());

    // Permissions
    const requestCamera = document.getElementById('request-camera');
    const requestLocation = document.getElementById('request-location');
    const requestBluetooth = document.getElementById('request-bluetooth');
    const permissionsComplete = document.getElementById('permissions-complete');

    requestCamera.addEventListener('click', () => this.requestCameraPermission());
    requestLocation.addEventListener('click', () => this.requestLocationPermission());
    requestBluetooth.addEventListener('click', () => this.requestBluetoothPermission());
    permissionsComplete.addEventListener('click', () => this.completePermissions());

    // Camera controls
    const startCamera = document.getElementById('start-camera');
    const irModeToggle = document.getElementById('ir-mode-toggle');
    const captureImage = document.getElementById('capture-image');

    startCamera.addEventListener('click', () => this.startCameraScan());
    irModeToggle.addEventListener('click', () => this.toggleIRMode());
    captureImage.addEventListener('click', () => this.captureEvidence());

    // Scan controls
    const networkScanBtn = document.getElementById('network-scan-btn');
    const bluetoothScanBtn = document.getElementById('bluetooth-scan-btn');
    const combinedScanBtn = document.getElementById('combined-scan-btn');
    const scanButton = document.getElementById('scan-button');
    const rescanButton = document.getElementById('rescan-button');

    networkScanBtn.addEventListener('click', () => this.setScanType('network'));
    bluetoothScanBtn.addEventListener('click', () => this.setScanType('bluetooth'));
    combinedScanBtn.addEventListener('click', () => this.setScanType('combined'));
    scanButton.addEventListener('click', () => this.startScan());
    rescanButton.addEventListener('click', () => this.startScan());

    // Results tabs
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // Filters
    const applyFiltersButton = document.getElementById('apply-filters');
    const clearFiltersButton = document.getElementById('clear-filters');

    applyFiltersButton.addEventListener('click', () => this.applyFilters());
    clearFiltersButton.addEventListener('click', () => this.clearFilters());

    // Export
    const exportJsonButton = document.getElementById('export-json');
    const exportCsvButton = document.getElementById('export-csv');
    const exportPdfButton = document.getElementById('export-pdf');
    const shareResultsButton = document.getElementById('share-results');

    exportJsonButton.addEventListener('click', () => this.exportResults('json'));
    exportCsvButton.addEventListener('click', () => this.exportResults('csv'));
    exportPdfButton.addEventListener('click', () => this.exportResults('pdf'));
    shareResultsButton.addEventListener('click', () => this.shareResults());

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 's':
            e.preventDefault();
            if (this.scanStatus === 'idle') {
              this.startScan();
            }
            break;
          case 'e':
            e.preventDefault();
            if (this.scanResults) {
              this.exportResults();
            }
            break;
        }
      }
    });

    // Window focus/blur
    window.addEventListener('focus', () => this.checkServerStatus());
    window.addEventListener('blur', () => this.pausePolling());
  }

  async loadComponents() {
    try {
      // Load navbar
      const navbarResponse = await fetch('components/navbar.html');
      const navbarHtml = await navbarResponse.text();
      document.getElementById('navbar-container').innerHTML = navbarHtml;

      // Load footer
      const footerResponse = await fetch('components/footer.html');
      const footerHtml = await footerResponse.text();
      document.getElementById('footer-container').innerHTML = footerHtml;
    } catch (error) {
      console.error('Error loading components:', error);
    }
  }

  // Legal Notice Methods
  showLegalNotice() {
    const modal = document.getElementById('legal-notice-modal');
    if (modal) {
      modal.classList.remove('hidden');
    }
  }

  acceptLegal() {
    const modal = document.getElementById('legal-notice-modal');
    if (modal) {
      modal.classList.add('hidden');
      this.showPermissionsSection();
    }
  }

  // Permission Methods
  showPermissionsSection() {
    document.getElementById('permissions-section').classList.remove('hidden');
  }

  async requestCameraPermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.permissions.camera = true;
      this.updatePermissionStatus('camera', 'Granted');
      stream.getTracks().forEach(track => track.stop()); // Stop the test stream
      this.checkPermissionsComplete();
    } catch (error) {
      this.permissions.camera = false;
      this.updatePermissionStatus('camera', 'Denied');
      this.showError('Camera permission denied');
    }
  }

  async requestLocationPermission() {
    try {
      await navigator.geolocation.getCurrentPosition(() => {});
      this.permissions.location = true;
      this.updatePermissionStatus('location', 'Granted');
      this.checkPermissionsComplete();
    } catch (error) {
      this.permissions.location = false;
      this.updatePermissionStatus('location', 'Denied');
      this.showError('Location permission denied');
    }
  }

  async requestBluetoothPermission() {
    try {
      if (navigator.bluetooth) {
        this.permissions.bluetooth = true;
        this.updatePermissionStatus('bluetooth', 'Granted');
        this.checkPermissionsComplete();
      } else {
        throw new Error('Bluetooth not supported');
      }
    } catch (error) {
      this.permissions.bluetooth = false;
      this.updatePermissionStatus('bluetooth', 'Not Supported');
      this.showWarning('Bluetooth not supported on this device');
    }
  }

  updatePermissionStatus(type, status) {
    const statusElement = document.getElementById(`${type}-status`);
    if (statusElement) {
      statusElement.textContent = status;
      statusElement.className = `permission-status status ${status.toLowerCase()}`;
    }
  }

  checkPermissionsComplete() {
    const allGranted = Object.values(this.permissions).every(perm => perm);
    const completeBtn = document.getElementById('permissions-complete');
    if (allGranted && completeBtn) {
      completeBtn.classList.remove('hidden');
    }
  }

  completePermissions() {
    document.getElementById('permissions-section').classList.add('hidden');
    this.showScanSection();
  }

  // Navigation Methods
  showScanSection() {
    document.getElementById('network-scan-section').classList.remove('hidden');
  }

  // Camera Methods
  async startCameraScan() {
    try {
      if (!this.permissions.camera) {
        this.showError('Camera permission required');
        return;
      }

      const constraints = {
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      this.cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
      const videoElement = document.getElementById('camera-video');
      videoElement.srcObject = this.cameraStream;
      videoElement.classList.remove('hidden');

      document.getElementById('camera-canvas').classList.remove('hidden');
      document.getElementById('capture-image').classList.remove('hidden');
      document.getElementById('camera-status').textContent = 'Camera active';

      this.startDetection();
    } catch (error) {
      this.showError('Failed to start camera: ' + error.message);
    }
  }

  startDetection() {
    if (!this.opencvLoaded) {
      this.showWarning('OpenCV not loaded yet');
      return;
    }

    this.detectionInterval = setInterval(() => {
      this.detectCameras();
    }, 1000);
  }

  detectCameras() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const ctx = canvas.getContext('2d');

    if (video.videoWidth === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    // Simple lens detection (placeholder for OpenCV implementation)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const detections = this.simpleLensDetection(imageData);

    this.drawDetections(detections);
  }

  simpleLensDetection(imageData) {
    const detections = [];
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;

    // Simple bright spot detection
    for (let y = 0; y < height - 10; y += 10) {
      for (let x = 0; x < width - 10; x += 10) {
        const index = (y * width + x) * 4;
        const r = data[index];
        const g = data[index + 1];
        const b = data[index + 2];
        const brightness = (r + g + b) / 3;

        if (brightness > 200) {
          detections.push({ x, y, confidence: brightness / 255 });
        }
      }
    }

    return detections;
  }

  drawDetections(detections) {
    const canvas = document.getElementById('camera-canvas');
    const ctx = canvas.getContext('2d');

    detections.forEach(detection => {
      ctx.strokeStyle = 'red';
      ctx.lineWidth = 2;
      ctx.strokeRect(detection.x - 5, detection.y - 5, 10, 10);

      ctx.fillStyle = 'red';
      ctx.font = '12px Arial';
      ctx.fillText(`${Math.round(detection.confidence * 100)}%`, detection.x + 10, detection.y - 10);
    });
  }

  toggleIRMode() {
    const button = document.getElementById('ir-mode-toggle');
    const isIRMode = button.textContent.includes('On');

    if (isIRMode) {
      button.textContent = 'IR Mode: Off';
      this.disableIRMode();
    } else {
      button.textContent = 'IR Mode: On';
      this.enableIRMode();
    }
  }

  enableIRMode() {
    // Increase exposure for IR detection
    if (this.cameraStream) {
      const videoTrack = this.cameraStream.getVideoTracks()[0];
      const capabilities = videoTrack.getCapabilities();

      if (capabilities.exposureMode) {
        videoTrack.applyConstraints({
          advanced: [{ exposureMode: 'manual', exposureCompensation: 2 }]
        });
      }
    }
  }

  disableIRMode() {
    if (this.cameraStream) {
      const videoTrack = this.cameraStream.getVideoTracks()[0];
      videoTrack.applyConstraints({
        advanced: [{ exposureMode: 'continuous' }]
      });
    }
  }

  captureEvidence() {
    const canvas = document.getElementById('camera-canvas');
    const imageData = canvas.toDataURL('image/png');

    this.capturedImages.push({
      data: imageData,
      timestamp: new Date().toISOString(),
      detections: this.currentDetections || []
    });

    this.updateCapturedImages();
    this.showSuccess('Evidence captured');
  }

  updateCapturedImages() {
    const container = document.getElementById('captured-images');
    if (!container) return;

    if (this.capturedImages.length === 0) {
      container.innerHTML = '<p>No camera detections captured.</p>';
      return;
    }

    container.innerHTML = this.capturedImages.map((image, index) => `
      <div class="captured-image-item">
        <img src="${image.data}" alt="Captured evidence ${index + 1}" style="max-width: 200px; margin: 10px;">
        <div class="image-info">
          <p>Captured: ${new Date(image.timestamp).toLocaleString()}</p>
          <button onclick="window.app.deleteCapturedImage(${index})">Delete</button>
        </div>
      </div>
    `).join('');
  }

  deleteCapturedImage(index) {
    if (index >= 0 && index < this.capturedImages.length) {
      this.capturedImages.splice(index, 1);
      this.updateCapturedImages();
      this.showSuccess('Image deleted successfully');
    } else {
      this.showError('Invalid image index');
    }
  }

  // Scan Methods
  setScanType(type) {
    this.currentScanType = type;

    // Update button states
    document.querySelectorAll('.scan-type-button').forEach(btn => {
      btn.classList.remove('active');
    });

    const activeBtn = document.getElementById(`${type}-scan-btn`);
    if (activeBtn) {
      activeBtn.classList.add('active');
    }
  }

  async startScan() {
    if (this.scanStatus !== 'idle') return;

    try {
      this.scanStatus = 'scanning';
      this.updateScanStatus('Scanning...', 'scanning');
      this.showProgressBar();

      const response = await fetch(`${this.apiBaseUrl}/scan/${this.currentScanType}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Scan failed: ${response.status}`);
      }

      const result = await response.json();
      this.scanResults = result;
      this.scanStatus = 'completed';

      this.displayResults(result);
      this.updateScanHistory(result);
      this.hideProgressBar();

    } catch (error) {
      this.scanStatus = 'error';
      this.showError('Scan failed: ' + error.message);
      this.hideProgressBar();
    }
  }

  updateScanStatus(message, status) {
    const statusElement = document.getElementById('status-indicator');
    if (statusElement) {
      const statusSpan = statusElement.querySelector('.status');
      if (statusSpan) {
        statusSpan.textContent = message;
        statusSpan.className = `status ${status}`;
      }
    }
  }

  showProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
      progressBar.classList.remove('hidden');
      this.animateProgress();
    }
  }

  hideProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
      progressBar.classList.add('hidden');
    }
  }

  animateProgress() {
    const progressFill = document.querySelector('.progress-fill');
    if (progressFill) {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
        }
        progressFill.style.width = `${progress}%`;
      }, 200);
    }
  }

  // Results Methods
  displayResults(data) {
    this.showResultsSection();

    // Update stats
    this.updateStats(data);

    // Display devices
    this.displayDevices(data.devices);

    // Show export options
    document.getElementById('export-options').classList.remove('hidden');

    // Play alert sound if high-risk devices found
    const highRiskDevices = data.devices.filter(d => d.riskLevel === 'high');
    if (highRiskDevices.length > 0) {
      this.playAlertSound();
    }
  }

  showResultsSection() {
    document.getElementById('results-section').classList.remove('hidden');
  }

  updateStats(data) {
    const devices = data.devices || [];
    const totalDevices = devices.length;
    const highRisk = devices.filter(d => d.riskLevel === 'high').length;
    const mediumRisk = devices.filter(d => d.riskLevel === 'medium').length;
    const lowRisk = devices.filter(d => d.riskLevel === 'low').length;

    document.getElementById('total-devices').textContent = totalDevices;
    document.getElementById('high-risk').textContent = highRisk;
    document.getElementById('medium-risk').textContent = mediumRisk;
    document.getElementById('low-risk').textContent = lowRisk;
  }

  displayDevices(devices) {
    const combinedList = document.getElementById('devices-list');
    const networkList = document.getElementById('devices-list-network');
    const bluetoothList = document.getElementById('devices-list-bluetooth');

    if (!devices || devices.length === 0) {
      const noDevicesHtml = '<p>No devices found.</p>';
      combinedList.innerHTML = noDevicesHtml;
      networkList.innerHTML = noDevicesHtml;
      bluetoothList.innerHTML = noDevicesHtml;
      return;
    }

    const deviceHtml = devices.map(device => this.createDeviceHtml(device)).join('');

    combinedList.innerHTML = deviceHtml;
    networkList.innerHTML = devices.filter(d => d.scanMethod === 'network_discovery').map(device => this.createDeviceHtml(device)).join('') || '<p>No network devices found.</p>';
    bluetoothList.innerHTML = devices.filter(d => d.scanMethod === 'bluetooth_discovery').map(device => this.createDeviceHtml(device)).join('') || '<p>No Bluetooth devices found.</p>';
  }

  createDeviceHtml(device) {
    const riskClass = `risk-${device.riskLevel || 'low'}`;
    const riskIcon = this.getRiskIcon(device.riskLevel);

    return `
      <div class="device-item ${riskClass}">
        <div class="device-header">
          <h4>${device.name || device.ip || device.mac || 'Unknown Device'}</h4>
          <span class="risk-badge ${riskClass}">${riskIcon} ${device.riskLevel || 'low'}</span>
        </div>
        <div class="device-details">
          <p><strong>Type:</strong> ${device.type || 'Unknown'}</p>
          <p><strong>Confidence:</strong> ${Math.round((device.confidence || 0) * 100)}%</p>
          <p><strong>Scan Method:</strong> ${this.formatScanMethod(device.scanMethod)}</p>
          ${device.ip ? `<p><strong>IP:</strong> ${device.ip}</p>` : ''}
          ${device.mac ? `<p><strong>MAC:</strong> ${device.mac}</p>` : ''}
          ${device.services ? `<p><strong>Services:</strong> ${device.services.join(', ')}</p>` : ''}
        </div>
      </div>
    `;
  }

  getRiskIcon(riskLevel) {
    switch (riskLevel) {
      case 'high': return '🔴';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return '⚪';
    }
  }

  formatScanMethod(method) {
    switch (method) {
      case 'network_discovery': return 'Network';
      case 'bluetooth_discovery': return 'Bluetooth';
      case 'camera_detection': return 'Camera';
      default: return method || 'Unknown';
    }
  }

  switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
  }

  // Filter Methods
  applyFilters() {
    const riskFilter = document.getElementById('filter-risk').value;
    const typeFilter = document.getElementById('filter-type').value;
    const confidenceFilter = parseInt(document.getElementById('filter-confidence').value) || 0;
    const methodFilter = document.getElementById('filter-scan-method').value;

    this.currentFilters = {
      riskLevel: riskFilter,
      deviceType: typeFilter,
      minConfidence: confidenceFilter / 100,
      scanMethod: methodFilter
    };

    this.filterDevices();
  }

  clearFilters() {
    document.getElementById('filter-risk').value = '';
    document.getElementById('filter-type').value = '';
    document.getElementById('filter-confidence').value = '';
    document.getElementById('filter-scan-method').value = '';

    this.currentFilters = {
      riskLevel: '',
      deviceType: '',
      minConfidence: '',
      scanMethod: ''
    };

    this.filterDevices();
  }

  filterDevices() {
    if (!this.scanResults || !this.scanResults.devices) return;

    let filteredDevices = [...this.scanResults.devices];

    if (this.currentFilters.riskLevel) {
      filteredDevices = filteredDevices.filter(d => d.riskLevel === this.currentFilters.riskLevel);
    }

    if (this.currentFilters.deviceType) {
      filteredDevices = filteredDevices.filter(d => d.type === this.currentFilters.deviceType);
    }

    if (this.currentFilters.minConfidence) {
      filteredDevices = filteredDevices.filter(d => (d.confidence || 0) >= this.currentFilters.minConfidence);
    }

    if (this.currentFilters.scanMethod) {
      filteredDevices = filteredDevices.filter(d => d.scanMethod === this.currentFilters.scanMethod);
    }

    this.displayDevices(filteredDevices);
  }

  // Export Methods
  exportResults(format) {
    if (!this.scanResults) {
      this.showError('No results to export');
      return;
    }

    switch (format) {
      case 'json':
        this.exportAsJson();
        break;
      case 'csv':
        this.exportAsCsv();
        break;
      case 'pdf':
        this.exportAsPdf();
        break;
      default:
        this.exportAsJson();
    }
  }

  exportAsJson() {
    const dataStr = JSON.stringify(this.scanResults, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    this.downloadBlob(dataBlob, 'scan-results.json');
  }

  exportAsCsv() {
    const devices = this.scanResults.devices || [];
    const headers = ['Name', 'Type', 'IP', 'MAC', 'Risk Level', 'Confidence', 'Scan Method'];
    const rows = devices.map(device => [
      device.name || '',
      device.type || '',
      device.ip || '',
      device.mac || '',
      device.riskLevel || '',
      Math.round((device.confidence || 0) * 100) + '%',
      this.formatScanMethod(device.scanMethod)
    ]);

    const csvContent = [headers, ...rows].map(row =>
      row.map(field => `"${field}"`).join(',')
    ).join('\n');

    const dataBlob = new Blob([csvContent], { type: 'text/csv' });
    this.downloadBlob(dataBlob, 'scan-results.csv');
  }

  exportAsPdf() {
    // Simple PDF export (would need jsPDF library for full implementation)
    this.showWarning('PDF export requires additional library. Exporting as JSON instead.');
    this.exportAsJson();
  }

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async shareResults() {
    if (!this.scanResults) {
      this.showError('No results to share');
      return;
    }

    const shareData = {
      title: 'Hidden Camera Scan Results',
      text: `Scan completed: ${this.scanResults.devices?.length || 0} devices found`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`);
        this.showSuccess('Results link copied to clipboard');
      }
    } catch (error) {
      this.showError('Failed to share results');
    }
  }

  // History Methods
  updateScanHistory(result) {
    this.scanHistory.unshift({
      timestamp: new Date().toISOString(),
      type: this.currentScanType,
      deviceCount: result.devices?.length || 0,
      result: result
    });

    // Keep only last 10 scans
    if (this.scanHistory.length > 10) {
      this.scanHistory = this.scanHistory.slice(0, 10);
    }

    this.updateHistoryDisplay();
  }

  updateHistoryDisplay() {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;

    if (this.scanHistory.length === 0) {
      historyList.innerHTML = '<p>No scan history available.</p>';
      return;
    }

    historyList.innerHTML = this.scanHistory.map((scan, index) => `
      <div class="history-item">
        <div class="history-header">
          <h4>${this.formatScanType(scan.type)} Scan</h4>
          <span class="history-date">${new Date(scan.timestamp).toLocaleString()}</span>
        </div>
        <p>${scan.deviceCount} devices found</p>
        <button onclick="window.app.loadHistoryScan(${index})">View Details</button>
      </div>
    `).join('');
  }

  formatScanType(type) {
    switch (type) {
      case 'network': return 'Network';
      case 'bluetooth': return 'Bluetooth';
      case 'combined': return 'Combined';
      default: return type;
    }
  }

  loadHistoryScan(index) {
    if (index >= 0 && index < this.scanHistory.length) {
      const scan = this.scanHistory[index];
      this.scanResults = scan.result;
      this.displayResults(scan.result);
      this.showSuccess('Loaded historical scan results');
    }
  }

  // Utility Methods
  async checkServerStatus() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/status`);
      const data = await response.json();

      if (data.status === 'running') {
        this.showSuccess('Server connected');
      } else {
        this.showWarning('Server status unknown');
      }
    } catch (error) {
      this.showWarning('Server not available');
    }
  }

  pausePolling() {
    if (this.statusPollingInterval) {
      clearInterval(this.statusPollingInterval);
      this.statusPollingInterval = null;
    }
  }

  loadOpenCV() {
    if (window.cv) {
      this.opencvLoaded = true;
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://docs.opencv.org/4.5.5/opencv.js';
    script.onload = () => {
      this.opencvLoaded = true;
      this.showSuccess('OpenCV loaded successfully');
    };
    script.onerror = () => {
      this.showWarning('OpenCV failed to load. Camera detection may not work properly.');
    };
    document.head.appendChild(script);
  }

  playAlertSound() {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn('Could not play alert sound:', error);
    }
  }

  // Notification Methods
  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showWarning(message) {
    this.showNotification(message, 'warning');
  }

  showInfo(message) {
    this.showNotification(message, 'info');
  }

  showNotification(message, type = 'info', duration = 5000) {
    // Remove existing notifications of the same type
    const existingNotifications = document.querySelectorAll(`.notification-${type}`);
    existingNotifications.forEach(notification => {
      notification.remove();
    });

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${this.getNotificationColor(type)};
      color: white;
      padding: 1rem 1.5rem;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 1060;
      max-width: 350px;
      animation: slideIn 0.3s ease-out;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 0.9rem;
      line-height: 1.4;
    `;

    notification.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        <span style="font-size: 1.2rem;">${this.getNotificationIcon(type)}</span>
        <span>${message}</span>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto remove
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.remove();
          }
        }, 300);
      }
    }, duration);

    // Click to dismiss
    notification.addEventListener('click', () => {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
        }
      }, 300);
    });
  }

  getNotificationColor(type) {
    switch (type) {
      case 'success': return '#10b981';
      case 'error': return '#ef4444';
      case 'warning': return '#f59e0b';
      case 'info': return '#3b82f6';
      default: return '#6b7280';
    }
  }

  getNotificationIcon(type) {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return '📢';
    }
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  window.app = new HiddenCameraFinder();
});
