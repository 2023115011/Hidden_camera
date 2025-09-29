// Hidden Camera Finder - Complete Professional Frontend Application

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
    const scanButton = document.getElementById('scan-button');
    const rescanButton = document.getElementById('rescan-button');
    const exportButton = document.getElementById('export-button');
    const acceptLegalBtn = document.getElementById('accept-legal');
    const cameraBtn = document.getElementById('request-camera');
    const locationBtn = document.getElementById('request-location');
    const bluetoothBtn = document.getElementById('request-bluetooth');
    const startCameraScanBtn = document.getElementById('start-camera-scan');
    const toggleIRBtn = document.getElementById('toggle-ir');
    const captureBtn = document.getElementById('capture-evidence');
    const applyFiltersBtn = document.getElementById('apply-filters');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const exportJsonBtn = document.getElementById('export-json');
    const exportCsvBtn = document.getElementById('export-csv');
    const shareBtn = document.getElementById('share-results');

    // Scan events
    scanButton?.addEventListener('click', () => this.startScan());
    rescanButton?.addEventListener('click', () => this.startScan());

    // Legal and permissions
    acceptLegalBtn?.addEventListener('click', () => this.acceptLegal());
    cameraBtn?.addEventListener('click', () => this.requestCameraPermission());
    locationBtn?.addEventListener('click', () => this.requestLocationPermission());
    bluetoothBtn?.addEventListener('click', () => this.requestBluetoothPermission());

    // Camera controls
    startCameraScanBtn?.addEventListener('click', () => this.startCameraScan());
    toggleIRBtn?.addEventListener('click', () => this.toggleIRMode());
    captureBtn?.addEventListener('click', () => this.captureEvidence());

    // Filters and export
    applyFiltersBtn?.addEventListener('click', () => this.applyFilters());
    clearFiltersBtn?.addEventListener('click', () => this.clearFilters());
    exportJsonBtn?.addEventListener('click', () => this.exportResults('json'));
    exportCsvBtn?.addEventListener('click', () => this.exportResults('csv'));
    exportButton?.addEventListener('click', () => this.exportResults('json'));
    shareBtn?.addEventListener('click', () => this.shareResults());

    // Tab switching
    document.querySelectorAll('.tab-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tabName = link.getAttribute('data-tab');
        this.switchTab(tabName);
      });
    });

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
              this.exportResults('json');
            }
            break;
        }
      }
    });

    // Window focus/blur
    window.addEventListener('focus', () => this.checkServerStatus());
    window.addEventListener('blur', () => this.pausePolling());
  }

  // ========== Legal Notice ==========
  showLegalNotice() {
    const legalNotice = document.getElementById('legal-notice');
    if (legalNotice) {
      legalNotice.style.display = 'block';
    }
  }

  acceptLegal() {
    const legalNotice = document.getElementById('legal-notice');
    if (legalNotice) {
      legalNotice.style.display = 'none';
    }
  }

  // ========== Permissions ==========
  async requestCameraPermission() {
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.permissions.camera = true;
      this.showSuccess('Camera permission granted ✅');
    } catch (err) {
      this.showError('Camera permission denied ❌');
    }
  }

  async requestLocationPermission() {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(() => {
        this.permissions.location = true;
        this.showSuccess('Location permission granted ✅');
      }, () => {
        this.showError('Location permission denied ❌');
      });
    }
  }

  async requestBluetoothPermission() {
    try {
      await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
      this.permissions.bluetooth = true;
      this.showSuccess('Bluetooth permission granted ✅');
    } catch (err) {
      this.showError('Bluetooth permission denied ❌');
    }
  }

  completePermissions() {
    if (Object.values(this.permissions).every(val => val)) {
      this.showSuccess('All permissions granted. You can start scanning 🚀');
    } else {
      this.showWarning('Please grant all permissions before proceeding.');
    }
  }

  // ========== Camera ==========
  async startCameraScan() {
    if (!this.permissions.camera) {
      this.showError('Grant camera permission first');
      return;
    }
    const video = document.getElementById('camera-feed');
    if (video) {
      video.srcObject = this.cameraStream;
      video.play();
      this.showInfo('Camera scan started 📹');
    }
  }

  toggleIRMode() {
    this.showInfo('IR Mode toggled (placeholder)');
  }

  captureEvidence() {
    if (!this.cameraStream) return;
    const canvas = document.createElement('canvas');
    const video = document.getElementById('camera-feed');
    if (video) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      const imgData = canvas.toDataURL('image/png');
      this.capturedImages.push(imgData);
      this.showSuccess('Evidence captured 📷');
    }
  }

  // ========== Scan ==========
  setScanType(type) {
    this.currentScanType = type;
  }

  async startScan() {
    try {
      this.setScanStatus('scanning');
      this.showProgressBar();

      const response = await this.makeRequest(`${this.apiBaseUrl}/scan?type=${this.currentScanType}`);
      const data = await response.json();

      if (data.success) {
        this.scanResults = data.data;
        this.scanHistory.push(this.scanResults);
        this.setScanStatus('completed');
        this.displayResults();
        this.loadScanHistory();
        this.loadDeviceStats();
        this.showSuccess('Scan completed successfully!');
      } else {
        throw new Error(data.message || 'Scan failed');
      }
    } catch (err) {
      console.error('Scan error:', err);
      this.setScanStatus('error');
      this.showError('Scan failed: ' + err.message);
    }
  }

  setScanStatus(status) {
    this.scanStatus = status;
    this.updateStatus();
  }

  switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => {
      el.style.display = 'none';
    });
    const targetTab = document.getElementById(tabName);
    if (targetTab) {
      targetTab.style.display = 'block';
    }
  }

  // ========== Filters ==========
  applyFilters() {
    const riskLevel = document.getElementById('filter-risk-level')?.value || '';
    const deviceType = document.getElementById('filter-device-type')?.value || '';
    const minConfidence = document.getElementById('filter-confidence')?.value || '';
    const scanMethod = document.getElementById('filter-scan-method')?.value || '';

    this.currentFilters = { riskLevel, deviceType, minConfidence, scanMethod };
    this.displayResults();
    this.showInfo('Filters applied');
  }

  clearFilters() {
    this.currentFilters = { riskLevel: '', deviceType: '', minConfidence: '', scanMethod: '' };
    // Reset form inputs
    document.getElementById('filter-risk-level').value = '';
    document.getElementById('filter-device-type').value = '';
    document.getElementById('filter-confidence').value = '';
    document.getElementById('filter-scan-method').value = '';
    this.displayResults();
    this.showInfo('Filters cleared');
  }

  // ========== Export ==========
  exportResults(type = 'json') {
    if (!this.scanResults) {
      this.showError('No results to export');
      return;
    }

    const dataStr = type === 'json' ?
      JSON.stringify(this.scanResults, null, 2) :
      this.convertToCSV(this.scanResults);

    const blob = new Blob([dataStr], {
      type: type === 'json' ? 'application/json' : 'text/csv'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan-results.${type}`;
    a.click();
    URL.revokeObjectURL(url);
    this.showSuccess(`Results exported as ${type.toUpperCase()}`);
  }

  convertToCSV(data) {
    if (!data.devices || !Array.isArray(data.devices)) return '';

    const headers = ['Name', 'Type', 'Location', 'IP', 'MAC', 'Risk Level', 'Status', 'Confidence', 'Scan Method'];
    const rows = data.devices.map(device => [
      device.name || 'Unknown',
      device.type || 'Unknown',
      device.location || 'Unknown',
      device.ip || 'N/A',
      device.mac || 'N/A',
      device.riskLevel || 'Unknown',
      device.isActive ? 'Active' : 'Inactive',
      Math.round((device.confidence || 0) * 100) + '%',
      device.scanMethod || 'Unknown'
    ]);

    return [headers, ...rows].map(row =>
      row.map(field => `"${field}"`).join(',')
    ).join('\n');
  }

  shareResults() {
    if (navigator.share && this.scanResults) {
      navigator.share({
        title: 'Hidden Camera Finder Results',
        text: `Scan completed: ${this.scanResults.devices?.length || 0} devices found`,
        url: window.location.href
      }).catch(() => {
        this.showInfo('Sharing not supported on this device');
      });
    } else {
      this.showInfo('Web Share API not supported');
    }
  }

  // ========== OpenCV ==========
  async loadOpenCV() {
    try {
      // Load OpenCV.js from CDN
      const script = document.createElement('script');
      script.src = 'https://docs.opencv.org/4.5.0/opencv.js';
      script.onload = () => {
        this.opencvLoaded = true;
        console.log('OpenCV loaded successfully');
        this.showInfo('Computer vision ready for lens detection');
      };
      script.onerror = () => {
        console.error('Failed to load OpenCV');
        this.showError('Computer vision library failed to load');
      };
      document.head.appendChild(script);
    } catch (error) {
      console.error('Error loading OpenCV:', error);
      this.showError('Failed to load computer vision library');
    }
  }

  // ========== History Display ==========
  async loadScanHistory() {
    try {
      const response = await this.makeRequest(`${this.apiBaseUrl}/scan/history`);
      const data = await response.json();

      if (data.success) {
        this.scanHistory = data.data.scans;
        this.updateHistoryDisplay();
      }
    } catch (error) {
      console.error('Error loading scan history:', error);
      this.showError('Failed to load scan history');
    }
  }

  updateHistoryDisplay() {
    const historyContainer = document.getElementById('history-container');
    if (!historyContainer) return;

    if (this.scanHistory.length === 0) {
      historyContainer.innerHTML = '<p>No scan history available.</p>';
      return;
    }

    historyContainer.innerHTML = this.scanHistory.map(scan => `
      <div class="history-item">
        <div class="history-header">
          <h4>Scan #${scan.scanId.substring(0, 8)}</h4>
          <span class="history-date">${new Date(scan.timestamp).toLocaleString()}</span>
        </div>
        <div class="history-details">
          <p><strong>Type:</strong> ${scan.scanType}</p>
          <p><strong>Devices Found:</strong> ${scan.devicesFound}</p>
          <p><strong>Duration:</strong> ${scan.duration}ms</p>
        </div>
      </div>
    `).join('');
  }

  // ========== Stats Display ==========
  async loadDeviceStats() {
    try {
      const response = await this.makeRequest(`${this.apiBaseUrl}/scan/stats`);
      const data = await response.json();

      if (data.success) {
        this.deviceStats = data.data;
        this.updateStatsDisplay();
      }
    } catch (error) {
      console.error('Error loading device stats:', error);
      this.showError('Failed to load device statistics');
    }
  }

  updateStatsDisplay() {
    const statsContainer = document.getElementById('stats-container');
    if (!statsContainer || !this.deviceStats) return;

    statsContainer.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <h3>Total Devices</h3>
          <span class="stat-number">${this.deviceStats.total}</span>
        </div>
        <div class="stat-card">
          <h3>High Risk</h3>
          <span class="stat-number high-risk">${this.deviceStats.byRiskLevel.high}</span>
        </div>
        <div class="stat-card">
          <h3>Medium Risk</h3>
          <span class="stat-number medium-risk">${this.deviceStats.byRiskLevel.medium}</span>
        </div>
        <div class="stat-card">
          <h3>Low Risk</h3>
          <span class="stat-number low-risk">${this.deviceStats.byRiskLevel.low}</span>
        </div>
        <div class="stat-card">
          <h3>Avg Confidence</h3>
          <span class="stat-number">${this.deviceStats.averageConfidence}%</span>
        </div>
        <div class="stat-card">
          <h3>Scan Type</h3>
          <span class="stat-number">${this.deviceStats.scanType}</span>
        </div>
      </div>
    `;
  }

  // ========== Real-time Status Updates ==========
  startStatusPolling() {
    if (this.statusPollingInterval) clearInterval(this.statusPollingInterval);

    this.statusPollingInterval = setInterval(async () => {
      if (this.scanStatus === 'scanning') {
        try {
          const response = await this.makeRequest(`${this.apiBaseUrl}/scan/status`);
          const data = await response.json();
          if (data.status !== 'scanning') {
            this.setScanStatus(data.status);
            if (data.status === 'completed') {
              this.scanResults = data.lastScan;
              this.displayResults();
            }
          }
        } catch (error) {
          console.error('Status polling error:', error);
        }
      }
    }, 1000);
  }

  stopStatusPolling() {
    if (this.statusPollingInterval) {
      clearInterval(this.statusPollingInterval);
      this.statusPollingInterval = null;
    }
  }

  // ========== Additional Missing Methods ==========

  async loadComponents() {
    try {
      // Load navbar
      const navbarResponse = await fetch('components/navbar.html');
      const navbarHtml = await navbarResponse.text();
      const navbarContainer = document.getElementById('navbar-container');
      if (navbarContainer) {
        navbarContainer.innerHTML = navbarHtml;
      }

      // Load footer
      const footerResponse = await fetch('components/footer.html');
      const footerHtml = await footerResponse.text();
      const footerContainer = document.getElementById('footer-container');
      if (footerContainer) {
        footerContainer.innerHTML = footerHtml;
      }
    } catch (error) {
      console.error('Error loading components:', error);
    }
  }

  updateStatus() {
    const statusIndicator = document.getElementById('status-indicator');
    const scanButton = document.getElementById('scan-button');

    if (statusIndicator) {
      statusIndicator.className = `status-indicator ${this.scanStatus}`;
      statusIndicator.querySelector('.status').textContent =
        this.scanStatus === 'idle' ? 'Ready to scan' :
        this.scanStatus === 'scanning' ? '🔍 Scanning...' :
        this.scanStatus === 'completed' ? '✅ Scan completed' :
        '❌ Scan failed';
    }

    if (scanButton) {
      scanButton.textContent = this.scanStatus === 'scanning' ? '🔍 Scanning...' : '🚀 Start Scan';
      scanButton.disabled = this.scanStatus === 'scanning';
    }
  }

  showProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
      progressBar.classList.remove('hidden');
      this.animateProgressBar();
    }
  }

  animateProgressBar() {
    const progressFill = document.querySelector('.progress-fill');
    if (!progressFill) return;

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

  async makeRequest(url, options = {}) {
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options
    };

    try {
      const response = await fetch(url, defaultOptions);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response;
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  }

  displayResults() {
    const resultsSection = document.getElementById('results-section');
    const devicesList = document.getElementById('devices-list');
    const exportButton = document.getElementById('export-button');

    if (resultsSection) resultsSection.classList.remove('hidden');
    if (exportButton) exportButton.classList.remove('hidden');

    // Update summary stats
    this.updateSummaryStats();

    // Check for high-risk cameras and play alert sound
    const highRiskCameras = this.scanResults?.devices?.filter(device =>
      device.riskLevel === 'high' && device.type.toLowerCase().includes('camera')
    ) || [];
    if (highRiskCameras.length > 0) {
      this.playAlertSound();
      this.showWarning(`Alert: ${highRiskCameras.length} high-risk camera(s) detected!`);
    }

    // Display devices
    if (!this.scanResults?.devices?.length) {
      if (devicesList) devicesList.innerHTML = '<p>No devices found in this scan.</p>';
    } else {
      if (devicesList) devicesList.innerHTML = this.scanResults.devices
        .map(device => this.createDeviceCard(device))
        .join('');
    }

    // Scroll to results
    if (resultsSection) resultsSection.scrollIntoView({ behavior: 'smooth' });
  }

  createDeviceCard(device) {
    const riskClass = device.riskLevel?.toLowerCase() || 'low';
    const statusIcon = device.isActive ? '🟢' : '🔴';
    const confidencePercent = Math.round((device.confidence || 0) * 100);

    return `
      <div class="device-card ${riskClass}-risk">
        <div class="device-header">
          <h4>${device.name || 'Unknown Device'}</h4>
          <span class="risk-badge ${riskClass}">${(device.riskLevel || 'low').toUpperCase()}</span>
        </div>
        <div class="device-details">
          <p><strong>Type:</strong> ${device.type || 'Unknown'}</p>
          <p><strong>Location:</strong> ${device.location || 'Unknown'}</p>
          <p><strong>IP:</strong> ${device.ip || 'N/A'}</p>
          <p><strong>MAC:</strong> ${device.mac || 'N/A'}</p>
          <p><strong>Status:</strong> ${statusIcon} ${device.isActive ? 'Active' : 'Inactive'}</p>
          <p><strong>Confidence:</strong> ${confidencePercent}%</p>
          <p><strong>Scan Method:</strong> ${device.scanMethod || 'Unknown'}</p>
          <p><strong>Last Seen:</strong> ${new Date(device.detectedAt || Date.now()).toLocaleString()}</p>
        </div>
      </div>
    `;
  }

  updateSummaryStats() {
    const totalDevices = document.getElementById('total-devices');
    const highRisk = document.getElementById('high-risk');
    const mediumRisk = document.getElementById('medium-risk');
    const lowRisk = document.getElementById('low-risk');

    if (!this.scanResults?.devices) return;

    const devices = this.scanResults.devices;
    const highCount = devices.filter(d => d.riskLevel === 'high').length;
    const mediumCount = devices.filter(d => d.riskLevel === 'medium').length;
    const lowCount = devices.filter(d => d.riskLevel === 'low').length;

    if (totalDevices) totalDevices.textContent = devices.length;
    if (highRisk) highRisk.textContent = highCount;
    if (mediumRisk) mediumRisk.textContent = mediumCount;
    if (lowRisk) lowRisk.textContent = lowCount;
  }

  showNotification(message, type = 'info', duration = 5000) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
      <span class="notification-icon">${this.getNotificationIcon(type)}</span>
      <span class="notification-message">${message}</span>
      <button class="notification-close">&times;</button>
    `;

    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => {
      notification.style.animation = 'slideIn 0.3s ease-out';
    }, 10);

    // Auto remove
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    }, duration);

    // Click to dismiss
    notification.querySelector('.notification-close').addEventListener('click', () => {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    });
  }

  getNotificationColor(type) {
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };
    return colors[type] || colors.info;
  }

  getNotificationIcon(type) {
    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };
    return icons[type] || icons.info;
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showWarning(message) {
    this.showNotification(message, 'warning');
  }

  showInfo(message) {
    this.showNotification(message, 'info');
  }

  playAlertSound() {
    try {
      // Create audio context
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();

      // Create oscillator for beep sound
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      // Connect nodes
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Configure sound
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // 800Hz beep
      oscillator.type = 'sine';

      // Volume envelope
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      // Play sound
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      console.warn('Could not play alert sound:', error);
      // Fallback: try HTML5 audio if available
      try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXrTp66hVFApGn+DyvmQdBzeL1fLOfCsFJHfH8N2QQAoUXr
