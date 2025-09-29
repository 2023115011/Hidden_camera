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
    this.initSocket();
  }

  init() {
    this.bindEvents();
    this.loadComponents();
    this.showLegalNotice();
    this.loadOpenCV();
    this.improveAccessibility();
    this.startPerformanceMonitoring();
  }

  initSocket() {
    // Initialize Socket.IO client
    this.socket = io('http://localhost:3000');

    this.socket.on('connect', () => {
      console.log('Connected to server via WebSocket');
      this.showInfo('Real-time updates enabled');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.showWarning('Real-time updates disabled');
    });

    this.socket.on('status', (data) => {
      console.log('Server status:', data);
    });

    // Scan events
    this.socket.on('scan:start', (data) => {
      console.log('Scan started:', data);
      this.setScanStatus('scanning');
      this.showInfo(`Starting ${data.scanType} scan...`);
    });

    this.socket.on('scan:complete', (data) => {
      console.log('Scan completed:', data);
      this.setScanStatus('completed');
      this.showSuccess(`${data.scanType} scan completed! Found ${data.devicesFound} devices.`);

      // Auto-refresh results if we're on the results page
      if (!document.getElementById('results-section').classList.contains('hidden')) {
        this.loadLatestResults();
      }
    });

    this.socket.on('scan:error', (data) => {
      console.error('Scan error:', data);
      this.setScanStatus('error');
      this.showError(`Scan failed: ${data.error}`);
    });

    this.socket.on('status:update', (data) => {
      console.log('Status update:', data);
      // Update UI with real-time status
    });
  }

  async loadLatestResults() {
    try {
      const response = await this.makeRequest(`${this.apiBaseUrl}/scan/results`);
      const data = await response.json();

      if (data.success) {
        this.scanResults = this.processScanResults(data.data);
        this.displayResults();
        this.loadScanHistory();
        this.loadDeviceStats();
      }
    } catch (error) {
      console.error('Error loading latest results:', error);
    }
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

    // Navbar mobile toggle
    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', () => {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) {
          navMenu.classList.toggle('active');
        }
      });
    }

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

    // Escape key for modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.querySelector('.legal-notice-modal:not(.hidden)');
        if (modal) {
          this.acceptLegal();
        }
      }
    });
  }

  async loadComponents() {
    try {
      // Load navbar
      const navbarResponse = await fetch('components/navbar.html');
      const navbarHtml = await navbarResponse.text();
      document.getElementById('navbar-container').innerHTML = navbarHtml;

      // Load footer
      const footerResponse = await fetch('components/footer-new.html');
      const footerHtml = await footerResponse.text();
      document.getElementById('footer-container').innerHTML = footerHtml;
    } catch (error) {
      console.error('Error loading components:', error);
    }
  }

  showLegalNotice() {
    const modal = document.getElementById('legal-notice-modal');
    modal.classList.remove('hidden');
  }

  acceptLegal() {
    const modal = document.getElementById('legal-notice-modal');
    modal.classList.add('hidden');
    this.showPermissionsSection();
  }

  showPermissionsSection() {
    const permissionsSection = document.getElementById('permissions-section');
    permissionsSection.classList.remove('hidden');
  }

  async requestCameraPermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      this.permissions.camera = true;
      document.getElementById('camera-status').textContent = 'Granted';
      document.getElementById('camera-status').className = 'status granted';
      stream.getTracks().forEach(track => track.stop()); // Stop immediately
      this.checkPermissionsComplete();
    } catch (error) {
      console.error('Camera permission denied:', error);
      document.getElementById('camera-status').textContent = 'Denied';
      document.getElementById('camera-status').className = 'status denied';
    }
  }

  async requestLocationPermission() {
    try {
      await navigator.permissions.query({ name: 'geolocation' });
      navigator.geolocation.getCurrentPosition(
        () => {
          this.permissions.location = true;
          document.getElementById('location-status').textContent = 'Granted';
          document.getElementById('location-status').className = 'status granted';
          this.checkPermissionsComplete();
        },
        () => {
          document.getElementById('location-status').textContent = 'Denied';
          document.getElementById('location-status').className = 'status denied';
        }
      );
    } catch (error) {
      console.error('Location permission error:', error);
    }
  }

  async requestBluetoothPermission() {
    if ('bluetooth' in navigator) {
      // Bluetooth scanning is handled by backend, just check if API is supported
      this.permissions.bluetooth = true;
      document.getElementById('bluetooth-status').textContent = 'Granted';
      document.getElementById('bluetooth-status').className = 'status granted';
      this.checkPermissionsComplete();
    } else {
      document.getElementById('bluetooth-status').textContent = 'Not Supported';
      document.getElementById('bluetooth-status').className = 'status denied';
    }
  }

  checkPermissionsComplete() {
    const allGranted = Object.values(this.permissions).every(p => p);
    const completeBtn = document.getElementById('permissions-complete');
    if (allGranted) {
      completeBtn.classList.remove('hidden');
    }
  }

  completePermissions() {
    const permissionsSection = document.getElementById('permissions-section');
    permissionsSection.classList.add('hidden');
    this.showScanSection();
  }

  showScanSection() {
    const networkScanSection = document.getElementById('network-scan-section');
    const cameraSection = document.getElementById('camera-section');
    const infoSection = document.getElementById('info-section');

    networkScanSection.classList.remove('hidden');
    cameraSection.classList.remove('hidden');
    infoSection.classList.remove('hidden');
  }

  setScanType(type) {
    this.currentScanType = type;
    const buttons = document.querySelectorAll('.scan-type-button');
    buttons.forEach(btn => btn.classList.remove('active'));
    document.getElementById(`${type}-scan-btn`).classList.add('active');
  }

  async startScan(options = {}) {
    try {
      if (!this.validateScanPrerequisites()) {
        return;
      }

      this.setScanStatus('scanning');
      this.showProgressBar();
      this.retryCount = 0;

      // Start real-time status polling
      this.startStatusPolling();

      // Build query parameters
      const queryParams = new URLSearchParams();
      if (options.riskLevel) queryParams.append('riskLevel', options.riskLevel);
      if (options.deviceType) queryParams.append('deviceType', options.deviceType);
      if (options.detectionProbability) queryParams.append('detectionProbability', options.detectionProbability);

      const url = `${this.apiBaseUrl}/scan/${this.currentScanType}`;
      const response = await this.makeRequest(url);
      const data = await response.json();

      if (data.success) {
        this.scanResults = this.processScanResults(data.data);
        if (this.scanResults) {
          this.displayResults();
          this.setScanStatus('completed');
          this.loadScanHistory();
          this.loadDeviceStats();
          this.showSuccess('Scan completed successfully!');
        } else {
          throw new Error('Failed to process scan results');
        }
      } else {
        throw new Error(data.message || 'Scan failed');
      }
    } catch (error) {
      console.error('Scan error:', error);
      this.handleScanError(error);
    } finally {
      this.hideProgressBar();
      this.stopStatusPolling();
    }
  }

  async startCameraScan() {
    try {
      const video = document.getElementById('camera-video');
      const canvas = document.getElementById('camera-canvas');
      const status = document.getElementById('camera-status');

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
      video.srcObject = this.cameraStream;
      video.classList.remove('hidden');
      canvas.classList.remove('hidden');

      status.textContent = 'Camera active - Scanning for lenses...';
      document.getElementById('capture-image').classList.remove('hidden');

      // Start detection
      this.startDetection();

    } catch (error) {
      console.error('Camera access failed:', error);
      this.showError('Failed to access camera');
    }
  }

  toggleIRMode() {
    const button = document.getElementById('ir-mode-toggle');
    const isIRMode = button.textContent.includes('On');

    if (isIRMode) {
      button.textContent = 'IR Mode: Off';
      // Reset to normal mode
      if (this.cameraStream) {
        const videoTrack = this.cameraStream.getVideoTracks()[0];
        const constraints = videoTrack.getConstraints();
        constraints.advanced = constraints.advanced || [];
        constraints.advanced = constraints.advanced.filter(c => !c.exposureMode);
        videoTrack.applyConstraints(constraints);
      }
    } else {
      button.textContent = 'IR Mode: On';
      // Enable high exposure for IR detection
      if (this.cameraStream) {
        const videoTrack = this.cameraStream.getVideoTracks()[0];
        videoTrack.applyConstraints({
          advanced: [{ exposureMode: 'manual', exposureCompensation: 2 }]
        });
      }
    }
  }

  startDetection() {
    if (!this.opencvLoaded) {
      this.showWarning('OpenCV not loaded yet. Detection starting when ready.');
      return;
    }

    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('detection-overlay');

    this.detectionInterval = setInterval(() => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        // Process frame for lens detection
        this.processFrame(canvas, overlay);
      }
    }, 100); // Process every 100ms
  }

  processFrame(canvas, overlay) {
    if (!window.cv || !window.cv.loaded) {
      // Fallback to simple detection if OpenCV not loaded
      this.simpleLensDetection(canvas, overlay);
      return;
    }

    try {
      const src = window.cv.imread(canvas);
      const gray = new window.cv.Mat();
      const circles = new window.cv.Mat();

      // Convert to grayscale
      window.cv.cvtColor(src, gray, window.cv.COLOR_RGBA2GRAY);

      // Detect circles (potential lenses)
      window.cv.HoughCircles(gray, circles, window.cv.HOUGH_GRADIENT, 1, 50, 50, 30, 10, 100);

      // Clear previous detections
      overlay.innerHTML = '';

      // Draw detected circles
      for (let i = 0; i < circles.cols; ++i) {
        const x = circles.data32F[i * 3];
        const y = circles.data32F[i * 3 + 1];
        const radius = circles.data32F[i * 3 + 2];

        // Create detection marker
        const marker = document.createElement('div');
        marker.className = 'detection-marker';
        marker.style.left = `${x - radius}px`;
        marker.style.top = `${y - radius}px`;
        marker.style.width = `${radius * 2}px`;
        marker.style.height = `${radius * 2}px`;
        marker.title = `Potential lens detected at (${Math.round(x)}, ${Math.round(y)})`;

        overlay.appendChild(marker);
      }

      // Clean up
      src.delete();
      gray.delete();
      circles.delete();

    } catch (error) {
      console.error('Frame processing error:', error);
      // Fallback to simple detection
      this.simpleLensDetection(canvas, overlay);
    }
  }

  simpleLensDetection(canvas, overlay) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const detections = [];

    // Simple bright spot detection
    for (let y = 0; y < canvas.height - 10; y += 10) {
      for (let x = 0; x < canvas.width - 10; x += 10) {
        const index = (y * canvas.width + x) * 4;
        const r = data[index];
        const g = data[index + 1];
        const b = data[index + 2];
        const brightness = (r + g + b) / 3;

        if (brightness > 200) {
          detections.push({ x, y, confidence: brightness / 255 });
        }
      }
    }

    // Clear previous detections
    overlay.innerHTML = '';

    // Draw detections
    detections.forEach(detection => {
      const marker = document.createElement('div');
      marker.className = 'detection-marker';
      marker.style.left = `${detection.x - 5}px`;
      marker.style.top = `${detection.y - 5}px`;
      marker.style.width = '10px';
      marker.style.height = '10px';
      marker.title = `Potential lens detected (confidence: ${Math.round(detection.confidence * 100)}%)`;

      overlay.appendChild(marker);
    });
  }

  captureEvidence() {
    const canvas = document.getElementById('camera-canvas');
    const imageData = canvas.toDataURL('image/png');
    const timestamp = new Date().toISOString();

    this.capturedImages.push({
      data: imageData,
      timestamp,
      type: 'evidence'
    });

    this.showSuccess('Evidence captured');
    this.updateCapturedImages();
  }

  updateCapturedImages() {
    const container = document.getElementById('captured-images');
    if (this.capturedImages.length === 0) {
      container.innerHTML = '<p>No camera detections captured.</p>';
      return;
    }

    container.innerHTML = this.capturedImages.map((img, index) => `
      <div class="captured-image">
        <img src="${img.data}" alt="Captured evidence ${index + 1}">
        <div class="image-info">
          <span>Captured: ${new Date(img.timestamp).toLocaleString()}</span>
          <button onclick="window.app.deleteCapturedImage(${index})">Delete</button>
        </div>
      </div>
    `).join('');
  }

  deleteCapturedImage(index) {
    this.capturedImages.splice(index, 1);
    this.updateCapturedImages();
  }

  loadOpenCV() {
    if (window.cv) {
      this.opencvLoaded = true;
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://docs.opencv.org/4.5.2/opencv.js';
    script.onload = () => {
      this.opencvLoaded = true;
      this.showInfo('OpenCV loaded successfully');
    };
    script.onerror = () => {
      this.showError('Failed to load OpenCV');
    };
    document.head.appendChild(script);
  }

  async makeRequest(url, options = {}) {
    const defaultOptions = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      ...options
    };

    const response = await fetch(url, defaultOptions);

    if (!response.ok) {
      if (response.status === 409) {
        throw new Error('A scan is already in progress');
      } else if (response.status === 429) {
        throw new Error('Too many requests. Please wait before trying again.');
      } else if (response.status >= 500) {
        throw new Error('Server error. Please try again later.');
      } else {
        throw new Error(`Request failed with status ${response.status}`);
      }
    }

    return response;
  }

  handleScanError(error) {
    this.retryCount++;

    if (this.retryCount < this.maxRetries && error.message.includes('Server error')) {
      this.showWarning(`Scan failed. Retrying... (${this.retryCount}/${this.maxRetries})`);
      setTimeout(() => this.startScan(), 2000 * this.retryCount);
      return;
    }

    this.setScanStatus('error');

    if (error.message.includes('already in progress')) {
      this.showWarning('A scan is already in progress. Please wait for it to complete.');
    } else if (error.message.includes('Too many requests')) {
      this.showError('Too many requests. Please wait before trying again.');
    } else if (error.message.includes('Server error')) {
      this.showError('Server is temporarily unavailable. Please try again later.');
    } else {
      this.showError('Failed to perform scan. Please check if the backend server is running.');
    }
  }

  setScanStatus(status) {
    this.scanStatus = status;
    this.updateStatus();

    const scanButton = document.getElementById('scan-button');
    const statusIndicator = document.querySelector('.status');

    switch (status) {
      case 'idle':
        statusIndicator.textContent = 'Ready to scan';
        statusIndicator.className = 'status idle';
        scanButton.disabled = false;
        scanButton.textContent = '🚀 Start Scan';
        break;
      case 'scanning':
        statusIndicator.textContent = 'Scanning...';
        statusIndicator.className = 'status scanning';
        scanButton.disabled = true;
        scanButton.textContent = '🔍 Scanning...';
        break;
      case 'completed':
        statusIndicator.textContent = 'Scan completed';
        statusIndicator.className = 'status completed';
        scanButton.disabled = false;
        scanButton.textContent = '✅ Scan Complete';
        break;
      case 'error':
        statusIndicator.textContent = 'Scan failed';
        statusIndicator.className = 'status error';
        scanButton.disabled = false;
        scanButton.textContent = '❌ Try Again';
        break;
    }
  }

  updateStatus() {
    // Could poll the status endpoint periodically
    // For now, just update based on local state
  }

  showProgressBar() {
    const progressBar = document.getElementById('progress-bar');
    const progressFill = progressBar.querySelector('.progress-fill');

    progressBar.classList.remove('hidden');

    // Simulate progress (in real app, this would come from server)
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

  hideProgressBar() {
    setTimeout(() => {
      const progressBar = document.getElementById('progress-bar');
      progressBar.classList.add('hidden');
      const progressFill = progressBar.querySelector('.progress-fill');
      progressFill.style.width = '0%';
    }, 500);
  }

  switchTab(tabName) {
    // Update tab buttons
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab content
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}-tab`);
    });

    // Update results display for the selected tab
    this.displayResultsForTab(tabName);
  }

  displayResultsForTab(tabName) {
    if (!this.scanResults) return;

    let devices = [];
    switch (tabName) {
      case 'camera':
        devices = this.capturedImages.map(img => ({
          name: `Captured Image ${new Date(img.timestamp).toLocaleString()}`,
          type: 'Camera Detection',
          location: 'Local Camera',
          riskLevel: 'high',
          confidence: 0.9,
          scanMethod: 'camera_detection',
          timestamp: img.timestamp
        }));
        break;
      case 'network':
        devices = this.scanResults.devices.filter(d => d.scanMethod === 'network_discovery');
        break;
      case 'bluetooth':
        devices = this.scanResults.devices.filter(d => d.scanMethod === 'bluetooth_discovery');
        break;
      case 'combined':
      default:
        devices = this.scanResults.devices;
        break;
    }

    const containerId = `devices-list${tabName === 'combined' ? '' : `-${tabName}`}`;
    const container = document.getElementById(containerId);

    if (devices.length === 0) {
      container.innerHTML = `<p>No ${tabName} devices found.</p>`;
    } else {
      container.innerHTML = devices.map(device => this.createDeviceCard(device)).join('');
    }
  }

  displayResults() {
    const resultsSection = document.getElementById('results-section');
    const exportOptions = document.getElementById('export-options');

    resultsSection.classList.remove('hidden');
    exportOptions.classList.remove('hidden');

    // Update summary stats
    this.updateSummaryStats();

    // Create/update risk distribution chart
    this.createRiskChart();

    // Display results for active tab
    const activeTab = document.querySelector('.tab-button.active').dataset.tab;
    this.displayResultsForTab(activeTab);

    // Check for high-risk cameras and play alert sound
    const highRiskCameras = this.scanResults.devices.filter(device =>
      device.riskLevel === 'high' && device.type.toLowerCase().includes('camera')
    );
    if (highRiskCameras.length > 0) {
      this.playAlertSound();
      this.showWarning(`Alert: ${highRiskCameras.length} high-risk camera(s) detected!`);
    }

    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth' });
  }

  createRiskChart() {
    const chartSection = document.getElementById('chart-section');
    const canvas = document.getElementById('risk-chart');

    if (!this.scanResults || !this.scanResults.devices) {
      chartSection.classList.add('hidden');
      return;
    }

    chartSection.classList.remove('hidden');

    const devices = this.scanResults.devices;
    const riskCounts = {
      high: devices.filter(d => d.riskLevel === 'high').length,
      medium: devices.filter(d => d.riskLevel === 'medium').length,
      low: devices.filter(d => d.riskLevel === 'low').length
    };

    // Destroy existing chart if it exists
    if (this.riskChart) {
      this.riskChart.destroy();
    }

    this.riskChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['High Risk', 'Medium Risk', 'Low Risk'],
        datasets: [{
          data: [riskCounts.high, riskCounts.medium, riskCounts.low],
          backgroundColor: [
            '#ef4444', // red for high risk
            '#f59e0b', // yellow for medium risk
            '#10b981'  // green for low risk
          ],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? Math.round((context.parsed / total) * 100) : 0;
                return `${context.label}: ${context.parsed} (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  updateSummaryStats() {
    const devices = this.scanResults.devices;
    const totalDevices = devices.length;
    const highRisk = devices.filter(d => d.riskLevel === 'high').length;
    const mediumRisk = devices.filter(d => d.riskLevel === 'medium').length;
    const lowRisk = devices.filter(d => d.riskLevel === 'low').length;

    document.getElementById('total-devices').textContent = totalDevices;
    document.getElementById('high-risk').textContent = highRisk;
    document.getElementById('medium-risk').textContent = mediumRisk;
    document.getElementById('low-risk').textContent = lowRisk;
  }

  createDeviceCard(device) {
    const riskClass = device.riskLevel.toLowerCase();
    const activeStatus = device.isActive ? 'Active' : 'Inactive';

    return `
      <div class="device-card">
        <div class="device-header">
          <span class="device-name">${device.name}</span>
          <span class="risk-badge ${riskClass}">${device.riskLevel} Risk</span>
        </div>
        <div class="device-details">
          <div class="detail-item">
            <span class="detail-label">Type</span>
            <span class="detail-value">${device.type.replace('_', ' ')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Location</span>
            <span class="detail-value">${device.location}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">IP</span>
            <span class="detail-value">${device.ip || 'N/A'}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Status</span>
            <span class="detail-value">${activeStatus}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Scan Method</span>
            <span class="detail-value">${device.scanMethod.replace('_', ' ')}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Confidence</span>
            <span class="detail-value">${(device.confidence * 100).toFixed(1)}%</span>
          </div>
        </div>
      </div>
    `;
  }

  exportResults(format = 'json') {
    if (!this.scanResults) {
      this.showError('No results to export');
      return;
    }

    const filteredDevices = this.applyDeviceFilters();
    const exportData = {
      ...this.scanResults,
      devices: filteredDevices,
      capturedImages: this.capturedImages,
      exportTimestamp: new Date().toISOString(),
      filtersApplied: this.currentFilters
    };

    if (format === 'pdf') {
      this.exportAsPDF(exportData);
      return;
    }

    let dataStr, mimeType, fileName;

    if (format === 'csv') {
      const headers = ['Name', 'Type', 'Risk Level', 'Location', 'IP', 'Status', 'Scan Method', 'Confidence', 'Detected At'];
      const csvRows = [
        headers.join(','),
        ...filteredDevices.map(device => [
          `"${device.name}"`,
          `"${device.type}"`,
          `"${device.riskLevel}"`,
          `"${device.location}"`,
          `"${device.ip || 'N/A'}"`,
          `"${device.isActive ? 'Active' : 'Inactive'}"`,
          `"${device.scanMethod}"`,
          `"${(device.confidence * 100).toFixed(1)}%"`,
          `"${device.detectedAt}"`
        ].join(','))
      ];
      dataStr = csvRows.join('\n');
      mimeType = 'text/csv;charset=utf-8;';
      fileName = `hidden-camera-${this.currentScanType}-${new Date().toISOString().split('T')[0]}.csv`;
    } else {
      dataStr = JSON.stringify(exportData, null, 2);
      mimeType = 'application/json;charset=utf-8;';
      fileName = `hidden-camera-${this.currentScanType}-${new Date().toISOString().split('T')[0]}.json`;
    }

    const dataUri = `data:${mimeType}` + encodeURIComponent(dataStr);

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', fileName);
    linkElement.click();

    this.showSuccess(`Results exported as ${format.toUpperCase()}`);
  }

  async exportAsPDF(data) {
    // Load jsPDF if not loaded
    if (!window.jspdf) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      document.head.appendChild(script);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text('Hidden Camera Scan Report', 20, 30);

    doc.setFontSize(12);
    doc.text(`Scan Type: ${data.scanType || 'Combined'}`, 20, 50);
    doc.text(`Total Devices: ${data.devices.length}`, 20, 60);
    doc.text(`High Risk: ${data.devices.filter(d => d.riskLevel === 'high').length}`, 20, 70);
    doc.text(`Generated: ${new Date().toISOString()}`, 20, 80);

    let y = 100;
    data.devices.forEach((device, index) => {
      if (y > 250) {
        doc.addPage();
        y = 30;
      }
      doc.text(`${index + 1}. ${device.name} (${device.riskLevel} risk)`, 20, y);
      y += 10;
    });

    doc.save(`hidden-camera-report-${new Date().toISOString().split('T')[0]}.pdf`);
    this.showSuccess('PDF report exported');
  }

  async shareResults() {
    if (!navigator.share) {
      this.showError('Web Share API not supported');
      return;
    }

    const shareData = {
      title: 'Hidden Camera Scan Results',
      text: `Found ${this.scanResults.devices.length} devices, ${this.scanResults.devices.filter(d => d.riskLevel === 'high').length} high risk`,
      url: window.location.href
    };

    try {
      await navigator.share(shareData);
      this.showSuccess('Results shared successfully');
    } catch (error) {
      console.error('Share failed:', error);
    }
  }

  playAlertSound() {
    // Create audio context for Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // Create oscillator for beep sound
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Configure sound: 800Hz sine wave beep for 0.5 seconds
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    // Volume envelope: start at 0.3, fade out
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    // Play the sound
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  }

  // Enhanced notification system
  showNotification(message, type = 'info', duration = 5000) {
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
    `;

    notification.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        <span>${this.getNotificationIcon(type)}</span>
        <span>${message}</span>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto remove
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    }, duration);

    // Click to dismiss
    notification.addEventListener('click', () => {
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

  // Load scan history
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
    }
  }

  updateHistoryDisplay() {
    const historySection = document.getElementById('history-section');
    const historyList = document.getElementById('history-list');

    if (!this.scanHistory || this.scanHistory.length === 0) {
      historySection.classList.add('hidden');
      return;
    }

    historySection.classList.remove('hidden');

    historyList.innerHTML = this.scanHistory
      .map(scan => `
        <div class="history-item">
          <div class="history-header">
            <span class="history-date">${new Date(scan.timestamp).toLocaleString()}</span>
            <span class="history-devices">${scan.devicesFound} devices found</span>
          </div>
          <div class="history-details">
            <span>Duration: ${Math.round(scan.duration / 1000)}s</span>
            <span>ID: ${scan.scanId.slice(0, 8)}...</span>
          </div>
        </div>
      `)
      .join('');
  }

  // Load device statistics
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
    }
  }

  updateStatsDisplay() {
    const statsSection = document.getElementById('stats-section');

    if (!this.deviceStats) {
      statsSection.classList.add('hidden');
      return;
    }

    statsSection.classList.remove('hidden');

    document.getElementById('stats-total').textContent = this.deviceStats.total;
    document.getElementById('stats-high').textContent = this.deviceStats.byRiskLevel.high;
    document.getElementById('stats-medium').textContent = this.deviceStats.byRiskLevel.medium;
    document.getElementById('stats-low').textContent = this.deviceStats.byRiskLevel.low;
    document.getElementById('stats-network').textContent = this.deviceStats.byScanMethod.network_discovery || 0;
    document.getElementById('stats-bluetooth').textContent = this.deviceStats.byScanMethod.bluetooth_discovery || 0;
    document.getElementById('stats-camera').textContent = this.capturedImages.length;
    document.getElementById('stats-confidence').textContent = `${this.deviceStats.averageConfidence}%`;
  }

  // Check server status
  async checkServerStatus() {
    try {
      const response = await fetch(`${this.apiBaseUrl.replace('/api', '')}/health`);
      const data = await response.json();

      if (data.status === 'OK') {
        this.showInfo('Server connection restored');
      }
    } catch (error) {
      this.showError('Server connection lost');
    }
  }

  // Start real-time status polling during scan
  startStatusPolling() {
    this.statusPollingInterval = setInterval(async () => {
      try {
        const response = await this.makeRequest(`${this.apiBaseUrl}/scan/status`);
        const data = await response.json();

        if (data.success) {
          // Update status if it has changed
          if (data.status !== this.scanStatus) {
            this.setScanStatus(data.status);
          }
        }
      } catch (error) {
        console.error('Error polling status:', error);
      }
    }, 1000); // Poll every second
  }

  // Stop status polling
  stopStatusPolling() {
    if (this.statusPollingInterval) {
      clearInterval(this.statusPollingInterval);
      this.statusPollingInterval = null;
    }
  }

  // Apply device filters
  applyDeviceFilters() {
    if (!this.scanResults || !this.scanResults.devices) {
      return [];
    }

    return this.scanResults.devices.filter(device => {
      if (this.currentFilters.riskLevel && device.riskLevel !== this.currentFilters.riskLevel) {
        return false;
      }
      if (this.currentFilters.deviceType && device.type !== this.currentFilters.deviceType) {
        return false;
      }
      if (this.currentFilters.minConfidence && device.confidence < parseInt(this.currentFilters.minConfidence)) {
        return false;
      }
      if (this.currentFilters.scanMethod && device.scanMethod !== this.currentFilters.scanMethod) {
        return false;
      }
      return true;
    });
  }

  // Apply filters from UI
  applyFilters() {
    this.currentFilters.riskLevel = document.getElementById('filter-risk').value;
    this.currentFilters.deviceType = document.getElementById('filter-type').value;
    this.currentFilters.minConfidence = document.getElementById('filter-confidence').value;
    this.currentFilters.scanMethod = document.getElementById('filter-scan-method').value;

    if (this.scanResults) {
      this.displayResults();
    }
  }

  // Clear all filters
  clearFilters() {
    this.currentFilters = {
      riskLevel: '',
      deviceType: '',
      minConfidence: '',
      scanMethod: ''
    };

    document.getElementById('filter-risk').value = '';
    document.getElementById('filter-type').value = '';
    document.getElementById('filter-confidence').value = '';
    document.getElementById('filter-scan-method').value = '';

    if (this.scanResults) {
      this.displayResults();
    }
  }

  // Pause polling when window loses focus
  pausePolling() {
    this.stopStatusPolling();
  }

  // Enhanced error handling for camera operations
  handleCameraError(error) {
    console.error('Camera error:', error);
    this.showError('Camera access failed: ' + error.message);
    this.cameraStream = null;
    this.detectionInterval && clearInterval(this.detectionInterval);
    this.detectionInterval = null;
  }

  // Enhanced permission checking
  checkAllPermissions() {
    const permissions = ['camera', 'location', 'bluetooth'];
    const granted = permissions.filter(perm => this.permissions[perm]);
    const denied = permissions.filter(perm => !this.permissions[perm]);

    if (granted.length === permissions.length) {
      this.showSuccess('All permissions granted!');
      this.completePermissions();
    } else if (denied.length > 0) {
      this.showWarning(`Permissions needed: ${denied.join(', ')}`);
    }
  }

  // Enhanced scan validation
  validateScanPrerequisites() {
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
  }

  // Enhanced results processing
  processScanResults(data) {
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
  }

  // Risk level calculation
  calculateRiskLevel(device) {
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
  }

  // Enhanced export with validation
  validateExportData(data) {
    if (!data || !Array.isArray(data.devices)) {
      throw new Error('Invalid data format for export');
    }

    if (data.devices.length === 0) {
      throw new Error('No data to export');
    }

    return true;
  }

  // Cleanup method for memory management
  cleanup() {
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
  }

  // Performance monitoring
  startPerformanceMonitoring() {
    this.performanceData = {
      startTime: Date.now(),
      scansPerformed: 0,
      averageScanTime: 0,
      errorsEncountered: 0
    };
  }

  recordScanPerformance(scanTime) {
    this.performanceData.scansPerformed++;
    this.performanceData.averageScanTime =
      (this.performanceData.averageScanTime * (this.performanceData.scansPerformed - 1) + scanTime) /
      this.performanceData.scansPerformed;
  }

  recordError() {
    this.performanceData.errorsEncountered++;
  }

  // Accessibility improvements
  improveAccessibility() {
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
  }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.app = new HiddenCameraFinder();
});
