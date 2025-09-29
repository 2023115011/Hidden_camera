const express = require('express');
const router = express.Router();
const scanController = require('../controllers/scanController');

// GET /api/scan - Perform combined scan (default)
router.get('/scan', scanController.performScan);

// GET /api/scan/network - Perform network scan
router.get('/scan/network', scanController.performNetworkScan);

// GET /api/scan/bluetooth - Perform Bluetooth scan
router.get('/scan/bluetooth', scanController.performBluetoothScan);

// GET /api/scan/combined - Perform combined scan
router.get('/scan/combined', scanController.performCombinedScan);

// GET /api/scan/results - Get scan results with optional filtering
router.get('/scan/results', scanController.getScanResults);

// GET /api/scan/status - Get scan status and recent history
router.get('/scan/status', scanController.getScanStatus);

// GET /api/scan/history - Get scan history with pagination
router.get('/scan/history', scanController.getScanHistory);

// GET /api/scan/stats - Get device statistics
router.get('/scan/stats', scanController.getDeviceStats);

// GET /api/scan/export - Export scan results (JSON/CSV)
router.get('/scan/export', scanController.exportScanResults);

// DELETE /api/scan - Clear scan results and history
router.delete('/scan', scanController.clearScanResults);

module.exports = router;
