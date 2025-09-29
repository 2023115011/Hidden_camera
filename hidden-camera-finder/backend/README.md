# Hidden Camera Finder Backend

A professional Node.js API for detecting hidden cameras and surveillance devices using network scanning, Bluetooth discovery, and computer vision analysis.

## Features

- 🔍 **Network Discovery**: Scan local networks for IP cameras and IoT devices
- 📱 **Bluetooth Scanning**: Detect nearby BLE devices with suspicious signatures
- 📷 **Camera Detection**: Real-time lens glint and IR hotspot detection
- 📊 **Risk Assessment**: Automatic risk level calculation and device classification
- 📈 **Statistics & Analytics**: Comprehensive device statistics and scan history
- 📤 **Data Export**: Export results in JSON and CSV formats
- 🔒 **Security**: Rate limiting, CORS, helmet security headers
- 📝 **Comprehensive Logging**: Winston-based logging with multiple transports
- 🧪 **Testing**: Full test suite with Jest and Supertest

## Quick Start

### Prerequisites

- Node.js 18.0.0 or higher
- npm 8.0.0 or higher
- Bluetooth adapter (for Bluetooth scanning)
- Camera access (for live detection)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/hidden-camera-finder/backend.git
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment configuration:
```bash
cp .env.example .env
```

4. Configure your environment variables in `.env`:
```env
NODE_ENV=development
PORT=3000
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
LOG_LEVEL=info
```

5. Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Core Scanning Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/scan` | Perform combined network and Bluetooth scan |
| POST | `/api/scan/network` | Perform network discovery scan |
| POST | `/api/scan/bluetooth` | Perform Bluetooth device scan |
| POST | `/api/scan/combined` | Perform combined scan (same as `/api/scan`) |

### Results & Data Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/scan/results` | Get scan results with optional filtering |
| GET | `/api/scan/status` | Get current scan status and recent history |
| GET | `/api/scan/history` | Get scan history with pagination |
| GET | `/api/scan/stats` | Get device statistics and analytics |
| GET | `/api/scan/export` | Export scan results (JSON/CSV) |
| DELETE | `/api/scan` | Clear scan results and history |

### System Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check endpoint |
| GET | `/api` | API documentation and available endpoints |

## Usage Examples

### Perform a Combined Scan

```bash
curl -X POST http://localhost:3000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"type": "combined", "duration": 15000}'
```

### Get Scan Results with Filtering

```bash
curl "http://localhost:3000/api/scan/results?riskLevel=high&minConfidence=0.8"
```

### Export Results as CSV

```bash
curl "http://localhost:3000/api/scan/export?format=csv" \
  -o scan-results.csv
```

## Scan Types

### Network Scan
- Discovers devices on local network
- Checks common camera ports (80, 443, 554, 8080, 8000)
- Uses mDNS/SSDP discovery for smart devices
- Risk assessment based on open ports and services

### Bluetooth Scan
- Scans for nearby BLE devices
- Detects suspicious device names and services
- RSSI-based proximity analysis
- Camera keyword detection in advertisements

### Combined Scan
- Runs both network and Bluetooth scans in parallel
- Deduplicates results by MAC/IP address
- Provides comprehensive device coverage

## Response Format

### Successful Scan Response
```json
{
  "success": true,
  "message": "combined scan completed successfully",
  "data": {
    "scanId": "uuid-v4",
    "devices": [
      {
        "id": "device_001",
        "name": "Wireless Camera Model A",
        "type": "wireless_camera",
        "location": "Local Network",
        "ip": "192.168.1.100",
        "mac": "AA:BB:CC:DD:EE:01",
        "riskLevel": "medium",
        "confidence": 0.85,
        "scanMethod": "network_discovery",
        "detectedAt": "2023-10-15T10:30:00Z"
      }
    ],
    "metadata": {
      "scanDuration": 12500,
      "totalDevicesScanned": 256,
      "devicesFound": 3,
      "detectionRate": "1.17",
      "scanMethod": "combined",
      "timestamp": "2023-10-15T10:30:00Z"
    },
    "timestamp": "2023-10-15T10:30:00Z",
    "totalFound": 3,
    "scanType": "combined"
  }
}
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Application environment |
| `PORT` | `3000` | Server port |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | CORS allowed origins |
| `RATE_LIMIT_MAX` | `100` | Maximum requests per window |
| `LOG_LEVEL` | `info` | Logging level (error, warn, info, debug) |
| `DEFAULT_SCAN_DURATION` | `10000` | Default scan duration in ms |
| `MAX_SCAN_DURATION` | `30000` | Maximum allowed scan duration |

### Scan Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `type` | string | `combined` | Scan type (network, bluetooth, combined) |
| `duration` | number | `10000` | Scan duration in milliseconds |
| `subnet` | string | `192.168.1.0/24` | Network subnet to scan |

## Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run CI tests
npm run test:ci
```

## Development

### Available Scripts

```bash
# Development server with auto-reload
npm run dev

# Production server
npm start

# Linting
npm run lint
npm run lint:fix

# Code formatting
npm run format
npm run format:check

# Security audit
npm run security
```

### Project Structure

```
backend/
├── controllers/          # Route controllers
│   └── scanController.js
├── middleware/           # Express middleware
│   └── errorHandler.js
├── routes/              # API routes
│   └── scan.js
├── utils/               # Utility modules
│   ├── networkScanner.js
│   ├── bluetoothScanner.js
│   ├── logger.js
│   └── validation.js
├── data/                # Static data files
│   └── devices.json
├── tests/               # Test files
│   └── scan.test.js
├── logs/                # Log files
├── server.js            # Main application file
├── package.json
├── .env.example
└── README.md
```

## Security Features

- **Rate Limiting**: Prevents abuse with configurable limits
- **CORS Protection**: Configurable cross-origin resource sharing
- **Security Headers**: Helmet.js provides comprehensive security headers
- **Input Validation**: Joi schema validation for all inputs
- **Error Handling**: Secure error responses without information leakage
- **Logging**: Comprehensive security event logging

## Performance

- **Asynchronous Operations**: All scanning operations are non-blocking
- **Parallel Processing**: Network and Bluetooth scans run concurrently
- **Memory Management**: Automatic cleanup of resources
- **Compression**: Response compression for better performance
- **Connection Pooling**: Efficient database connections (when implemented)

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -am 'Add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

- 📧 **Email**: support@hidden-camera-finder.com
- 🐛 **Issues**: [GitHub Issues](https://github.com/hidden-camera-finder/backend/issues)
- 📖 **Documentation**: [API Docs](https://api.hidden-camera-finder.com)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/hidden-camera-finder/backend/discussions)

## Changelog

### v1.0.0
- Initial release with core scanning functionality
- Network and Bluetooth device discovery
- Risk assessment and device classification
- Comprehensive API with filtering and export
- Security features and logging
- Full test coverage

---

**⚠️ Disclaimer**: This tool is for personal privacy protection only. Use responsibly and only scan your own property or with explicit permission. Always respect privacy laws in your jurisdiction.
