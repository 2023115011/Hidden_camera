# API Reference

## Overview

The Hidden Camera Finder API provides RESTful endpoints for scanning and detecting potential hidden cameras in a network environment. The API is built with Express.js and follows standard REST conventions.

**Base URL**: `http://localhost:3000/api` (development)
**Content Type**: `application/json`
**Authentication**: None (public API)

## Endpoints

### Health Check

#### GET /health

Returns the health status of the API server.

**Response**:
```json
{
  "status": "OK",
  "message": "Hidden Camera Finder API is running",
  "timestamp": "2023-10-15T10:30:00.000Z"
}
```

**Status Codes**:
- `200` - Server is healthy

### Scan Operations

#### GET /api/scan

Initiates a scan for hidden cameras and returns the results.

**Description**: Performs a mock scan operation that simulates detecting cameras in the network. In a production environment, this would perform actual network scanning.

**Response**:
```json
{
  "success": true,
  "message": "Scan completed successfully",
  "data": {
    "timestamp": "2023-10-15T10:30:00.000Z",
    "devices": [
      {
        "id": "device_001",
        "name": "Wireless Camera Model A",
        "type": "wireless_camera",
        "location": "Living Room",
        "ipAddress": "192.168.1.100",
        "macAddress": "AA:BB:CC:DD:EE:01",
        "manufacturer": "GenericCam Inc.",
        "model": "WC-A100",
        "firmwareVersion": "1.2.3",
        "lastSeen": "2023-10-15T10:30:00Z",
        "signalStrength": -45,
        "isActive": true,
        "ports": [80, 554, 1935],
        "protocols": ["RTSP", "HTTP"],
        "riskLevel": "medium",
        "description": "Wireless IP camera with motion detection"
      }
    ],
    "totalFound": 1
  }
}
```

**Status Codes**:
- `200` - Scan completed successfully
- `500` - Internal server error

#### GET /api/scan/results

Retrieves the results of the most recent scan.

**Description**: Returns the cached results from the last scan operation. If no scan has been performed, returns an error.

**Response** (Success):
```json
{
  "success": true,
  "data": {
    "timestamp": "2023-10-15T10:30:00.000Z",
    "devices": [...],
    "totalFound": 5
  }
}
```

**Response** (No Results):
```json
{
  "success": false,
  "message": "No scan results available. Please perform a scan first."
}
```

**Status Codes**:
- `200` - Results retrieved successfully
- `404` - No scan results available

#### GET /api/scan/status

Returns the current status of the scanning system.

**Description**: Provides information about the current scan state and the timestamp of the last completed scan.

**Response**:
```json
{
  "success": true,
  "status": "idle",
  "lastScan": "2023-10-15T10:30:00.000Z"
}
```

**Status Values**:
- `idle` - No scan in progress
- `scanning` - Scan currently running
- `completed` - Last scan finished successfully
- `error` - Last scan failed

**Status Codes**:
- `200` - Status retrieved successfully

## Data Models

### Device Object

Represents a detected camera or surveillance device.

```json
{
  "id": "string",              // Unique identifier
  "name": "string",            // Human-readable name
  "type": "string",            // Device type (wireless_camera, security_camera, etc.)
  "location": "string",        // Physical location
  "ipAddress": "string|null",  // IP address (null for non-network devices)
  "macAddress": "string|null", // MAC address (null for non-network devices)
  "manufacturer": "string",    // Device manufacturer
  "model": "string",           // Device model
  "firmwareVersion": "string", // Firmware version
  "lastSeen": "string",        // ISO 8601 timestamp
  "signalStrength": "number|null", // Signal strength in dBm (null if N/A)
  "isActive": "boolean",       // Whether device is currently active
  "ports": "array",            // Open ports (array of numbers)
  "protocols": "array",        // Supported protocols (array of strings)
  "riskLevel": "string",       // Risk assessment: "low", "medium", "high"
  "description": "string"      // Detailed description
}
```

### Scan Result Object

Contains the complete results of a scan operation.

```json
{
  "timestamp": "string",       // ISO 8601 timestamp of scan completion
  "devices": "Device[]",       // Array of detected devices
  "totalFound": "number"       // Total number of devices found
}
```

## Error Responses

All API errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "message": "string",        // Human-readable error message
    "details": "string"         // Detailed error information (development only)
  },
  "timestamp": "string"        // ISO 8601 timestamp
}
```

### Common Error Codes

- `400` - Bad Request (validation errors)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error (unexpected errors)

## Rate Limiting

Currently, no rate limiting is implemented. In production, consider implementing rate limiting to prevent abuse.

## CORS

The API supports Cross-Origin Resource Sharing (CORS) for web browser clients. All origins are allowed in development.

## Content Negotiation

The API only supports JSON content type. Requests with other content types will be rejected.

## Versioning

The API is currently unversioned. For future versions, consider using URL path versioning (e.g., `/api/v1/scan`).

## SDKs and Libraries

No official SDKs are available yet. Use standard HTTP libraries:

- **JavaScript**: `fetch()` or `axios`
- **Python**: `requests`
- **curl**: `curl -X GET http://localhost:3000/api/scan`

## Examples

### JavaScript (Browser)

```javascript
// Perform a scan
fetch('http://localhost:3000/api/scan')
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      console.log('Scan completed:', data.data);
    } else {
      console.error('Scan failed:', data.message);
    }
  })
  .catch(error => console.error('Error:', error));

// Get scan status
fetch('http://localhost:3000/api/scan/status')
  .then(response => response.json())
  .then(data => console.log('Status:', data.status));
```

### curl

```bash
# Health check
curl -X GET http://localhost:3000/health

# Perform scan
curl -X GET http://localhost:3000/api/scan

# Get results
curl -X GET http://localhost:3000/api/scan/results

# Get status
curl -X GET http://localhost:3000/api/scan/status
```

## Testing

Use the included test suite to verify API functionality:

```bash
cd backend
npm test
```

## Troubleshooting

### Common Issues

1. **Connection Refused**: Ensure the server is running on port 3000
2. **CORS Errors**: Check that the frontend is served from the correct origin
3. **Empty Results**: The mock data may not include devices for certain scans

### Debug Mode

Set `NODE_ENV=development` to see detailed error information in responses.

## Changelog

### Version 1.0.0
- Initial API release
- Basic scan functionality
- Mock data implementation
- Health check endpoint
