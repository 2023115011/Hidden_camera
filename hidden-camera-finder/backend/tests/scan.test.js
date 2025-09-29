const request = require('supertest');
const app = require('../server');
const fs = require('fs').promises;
const path = require('path');

describe('Scan API', () => {
  describe('GET /api/scan', () => {
    it('should perform a scan and return results', async () => {
      const response = await request(app)
        .get('/api/scan')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('message', 'Scan completed successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('timestamp');
      expect(response.body.data).toHaveProperty('devices');
      expect(response.body.data).toHaveProperty('totalFound');
      expect(Array.isArray(response.body.data.devices)).toBe(true);
    });

    it('should return devices with correct structure', async () => {
      const response = await request(app)
        .get('/api/scan')
        .expect(200);

      const devices = response.body.data.devices;
      if (devices.length > 0) {
        const device = devices[0];
        expect(device).toHaveProperty('id');
        expect(device).toHaveProperty('name');
        expect(device).toHaveProperty('type');
        expect(device).toHaveProperty('location');
        expect(device).toHaveProperty('riskLevel');
        expect(device).toHaveProperty('isActive');
      }
    });
  });

  describe('GET /api/scan/results', () => {
    it('should return 404 when no scan has been performed', async () => {
      // Reset scan results by restarting the app context
      // In a real scenario, you'd mock this
      const response = await request(app)
        .get('/api/scan/results')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
    });

    it('should return scan results after performing a scan', async () => {
      // First perform a scan
      await request(app)
        .get('/api/scan')
        .expect(200);

      // Then get results
      const response = await request(app)
        .get('/api/scan/results')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('GET /api/scan/status', () => {
    it('should return scan status', async () => {
      const response = await request(app)
        .get('/api/scan/status')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('status');
      expect(['idle', 'scanning', 'completed', 'error']).toContain(response.body.status);
    });
  });
});

describe('Health Check', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('timestamp');
    });
  });
});

describe('Error Handling', () => {
  it('should return 404 for unknown routes', async () => {
    const response = await request(app)
      .get('/api/unknown')
      .expect(404);

    expect(response.body).toHaveProperty('error', 'Not Found');
  });

  it('should handle invalid JSON gracefully', async () => {
    const response = await request(app)
      .post('/api/scan')
      .set('Content-Type', 'application/json')
      .send('invalid json')
      .expect(400);
  });
});

// Test data validation
describe('Data Integrity', () => {
  it('should have valid devices.json structure', async () => {
    const devicesPath = path.join(__dirname, '../data/devices.json');
    const data = await fs.readFile(devicesPath, 'utf8');
    const devices = JSON.parse(data);

    expect(Array.isArray(devices)).toBe(true);

    devices.forEach(device => {
      expect(device).toHaveProperty('id');
      expect(device).toHaveProperty('name');
      expect(device).toHaveProperty('type');
      expect(device).toHaveProperty('location');
      expect(device).toHaveProperty('riskLevel');
      expect(['low', 'medium', 'high']).toContain(device.riskLevel);
    });
  });
});

// Additional comprehensive tests
describe('Advanced API Features', () => {
  describe('GET /api/scan/history', () => {
    it('should return scan history', async () => {
      const response = await request(app)
        .get('/api/scan/history')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('scans');
      expect(response.body.data).toHaveProperty('total');
      expect(Array.isArray(response.body.data.scans)).toBe(true);
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/scan/history?limit=5&offset=0')
        .expect(200);

      expect(response.body.data.limit).toBe(5);
      expect(response.body.data.offset).toBe(0);
    });
  });

  describe('GET /api/scan/stats', () => {
    it('should return 404 when no scan results available', async () => {
      const response = await request(app)
        .get('/api/scan/stats')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('No scan results available');
    });

    it('should return device statistics after scan', async () => {
      // First perform a scan
      await request(app).get('/api/scan');

      const response = await request(app)
        .get('/api/scan/stats')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('total');
      expect(response.body.data).toHaveProperty('byRiskLevel');
      expect(response.body.data).toHaveProperty('byType');
      expect(response.body.data).toHaveProperty('byStatus');
    });
  });

  describe('GET /api/scan/export', () => {
    it('should return 404 when no scan results available', async () => {
      const response = await request(app)
        .get('/api/scan/export')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should export results as JSON', async () => {
      // First perform a scan
      await request(app).get('/api/scan');

      const response = await request(app)
        .get('/api/scan/export')
        .expect(200);

      expect(response.headers['content-type']).toContain('application/json');
      expect(response.headers['content-disposition']).toContain('attachment');
    });

    it('should export results as CSV', async () => {
      // First perform a scan
      await request(app).get('/api/scan');

      const response = await request(app)
        .get('/api/scan/export?format=csv')
        .expect(200);

      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
    });
  });

  describe('DELETE /api/scan', () => {
    it('should clear scan results and history', async () => {
      // First perform a scan
      await request(app).get('/api/scan');

      const response = await request(app)
        .delete('/api/scan')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.message).toContain('cleared');
    });
  });

  describe('Query Parameters', () => {
    it('should handle scan with risk level filter', async () => {
      const response = await request(app)
        .get('/api/scan?riskLevel=high')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
    });

    it('should handle scan with device type filter', async () => {
      const response = await request(app)
        .get('/api/scan?deviceType=hidden_camera')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
    });

    it('should handle results with filters', async () => {
      // First perform a scan
      await request(app).get('/api/scan');

      const response = await request(app)
        .get('/api/scan/results?riskLevel=high&minConfidence=0.8')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('filters');
    });
  });
});

describe('Security and Headers', () => {
  it('should include security headers', async () => {
    const response = await request(app)
      .get('/api/scan/status')
      .expect(200);

    expect(response.headers).toHaveProperty('x-request-id');
  });

  it('should handle CORS properly', async () => {
    const response = await request(app)
      .get('/api/scan/status')
      .set('Origin', 'http://localhost:3000')
      .expect(200);

    expect(response.headers).toHaveProperty('access-control-allow-origin');
  });
});

describe('Performance', () => {
  it('should complete scan within reasonable time', async () => {
    const startTime = Date.now();
    
    await request(app)
      .get('/api/scan')
      .expect(200);

    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
  });
});