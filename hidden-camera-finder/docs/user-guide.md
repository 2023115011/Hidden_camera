# User Guide

## Introduction

Welcome to Hidden Camera Finder! This application helps you detect potential hidden cameras and surveillance devices in your environment. Whether you're concerned about privacy in your home, office, or public spaces, this tool provides an easy way to scan for and identify suspicious devices.

## What is Hidden Camera Finder?

Hidden Camera Finder is a web-based application that simulates scanning for hidden cameras in your network. It provides:

- **Network Scanning**: Detects IP cameras and IoT devices
- **Risk Assessment**: Categorizes devices by security risk level
- **Device Information**: Detailed information about detected devices
- **Export Functionality**: Save scan results for later analysis

⚠️ **Important Note**: This is a demonstration application using mock data. It does not perform actual network scanning or detect real hidden cameras.

## Getting Started

### Prerequisites

Before using Hidden Camera Finder, ensure you have:

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Node.js 14 or higher installed
- Internet connection (for loading the application)

### Installation

1. **Download the Project**
   ```
   git clone https://github.com/yourusername/hidden-camera-finder.git
   cd hidden-camera-finder
   ```

2. **Run the Setup Script**
   ```bash
   ./scripts/setup.sh
   ```
   This script will:
   - Check for Node.js installation
   - Install backend dependencies
   - Create environment configuration

3. **Start the Application**
   ```bash
   # Start the backend server
   cd backend
   npm start

   # In another terminal, open the frontend
   # Open frontend/index.html in your web browser
   ```

### Quick Start

1. Open `frontend/index.html` in your web browser
2. Click the "🚀 Start Scan" button
3. Wait for the scan to complete
4. Review the results in the "Scan Results" section

## Using the Application

### Main Interface

The application consists of three main sections:

1. **Navigation Bar**: Quick access to different sections
2. **Scan Section**: Main scanning functionality
3. **Results Section**: Display of scan results

### Performing a Scan

1. **Click "Start Scan"**
   - The button will change to "🔍 Scanning..." during the process
   - A progress bar will appear showing scan progress

2. **Wait for Completion**
   - The scan takes approximately 2 seconds to complete
   - Status indicators show the current scan state

3. **Review Results**
   - Scan results appear below the scan button
   - Summary statistics show total devices and risk levels
   - Individual device cards display detailed information

### Understanding Results

#### Summary Statistics

The results summary shows:
- **Total Devices Found**: Number of devices detected
- **High Risk**: Devices flagged as high security risk
- **Medium Risk**: Devices with moderate risk
- **Low Risk**: Devices with minimal risk

#### Device Information

Each detected device shows:
- **Device Name**: Human-readable identifier
- **Type**: Category of device (camera, webcam, etc.)
- **Location**: Where the device was detected
- **IP Address**: Network address (if applicable)
- **Status**: Active or inactive
- **Risk Level**: Color-coded risk assessment
- **Additional Details**: Manufacturer, model, protocols, etc.

#### Risk Levels

- 🔴 **High Risk**: Suspicious devices that may be hidden cameras
- 🟡 **Medium Risk**: Standard cameras that could be monitored
- 🟢 **Low Risk**: Benign devices like webcams or known cameras

### Exporting Results

1. After a scan completes, an "Export Results" button appears
2. Click to download scan results as a JSON file
3. The file includes all device information and scan metadata

### Re-scanning

- Use the "Scan Again" button to perform another scan
- Previous results will be replaced with new findings

## Device Types

Hidden Camera Finder can detect various types of devices:

- **Wireless Cameras**: WiFi-enabled IP cameras
- **Security Cameras**: Professional surveillance systems
- **Baby Monitors**: Audio/video monitoring devices
- **Doorbell Cameras**: Smart doorbell systems
- **Webcams**: USB or built-in computer cameras
- **DVR Systems**: Digital video recorders

## Troubleshooting

### Common Issues

#### "Failed to perform scan"
- **Cause**: Backend server not running
- **Solution**: Ensure `npm start` is running in the backend directory

#### "No devices found"
- **Cause**: Mock data randomization
- **Solution**: Try scanning again (results vary randomly)

#### "Connection refused"
- **Cause**: Wrong server URL or port
- **Solution**: Check that server is running on `http://localhost:3000`

#### "CORS error"
- **Cause**: Browser security restrictions
- **Solution**: Serve frontend from a local server or disable CORS checks

### Browser Compatibility

- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

### Performance Tips

- Close other applications during scanning
- Ensure stable internet connection
- Use a modern browser for best performance

## Security Considerations

### Privacy
- The application runs locally on your machine
- No data is sent to external servers
- Scan results are stored only in your browser

### Network Safety
- The demo version uses mock data only
- No actual network scanning is performed
- Safe to run on any network

### Best Practices
- Regularly scan your environment
- Keep firmware updated on real devices
- Use strong passwords on network devices
- Monitor your network for unauthorized devices

## Advanced Usage

### API Access

For developers or advanced users, the backend provides a REST API:

```bash
# Health check
curl http://localhost:3000/health

# Perform scan
curl http://localhost:3000/api/scan

# Get results
curl http://localhost:3000/api/scan/results
```

See [API Reference](api-reference.md) for complete documentation.

### Development Mode

Run the backend in development mode for auto-restart:

```bash
cd backend
npm run dev
```

### Testing

Run the test suite to verify functionality:

```bash
cd backend
npm test
```

## Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
PORT=3000
NODE_ENV=development
LOG_LEVEL=info
SCAN_TIMEOUT=5000
MAX_SCAN_RESULTS=50
```

### Customization

The mock data can be modified in `backend/data/devices.json` to simulate different scenarios.

## Support

### Getting Help

- Check this user guide first
- Review the [API Reference](api-reference.md)
- Check the [Architecture Documentation](architecture.md)
- Look at the [Contributing Guide](../CONTRIBUTING.md)

### Reporting Issues

Found a bug or have a suggestion?

1. Check existing issues on GitHub
2. Create a new issue with:
   - Steps to reproduce
   - Expected vs actual behavior
   - Browser and OS information
   - Screenshots if applicable

### Contributing

We welcome contributions! See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines.

## FAQ

**Q: Does this app detect real hidden cameras?**
A: No, this is a demonstration application using mock data. It shows how such an app would work.

**Q: Can I use this on my phone?**
A: Yes, open the HTML file in your mobile browser.

**Q: Is my data safe?**
A: Yes, everything runs locally. No data is sent to external servers.

**Q: How accurate are the results?**
A: Since it's mock data, results are simulated. Real scanning would require network access permissions.

**Q: Can I integrate this with other tools?**
A: Yes, the API can be used by other applications.

## Changelog

### Version 1.0.0
- Initial release
- Mock scanning functionality
- Web-based interface
- Export capabilities
- Comprehensive documentation

## License

This project is licensed under the MIT License. See [LICENSE](../LICENSE) for details.

## Acknowledgments

- Built with Node.js and Express
- Styled with modern CSS
- Tested with Jest
- Icons from various open-source projects
