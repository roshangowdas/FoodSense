const express = require('express');
const router = express.Router();
const dispenseController = require('../controllers/dispenseController');

// POST /api/dispense/request - Student / Frontend requests water dispensing
router.post('/request', dispenseController.requestDispense);

// GET /api/dispense/pending - ESP32 polls to check for pending dispensing job
router.get('/pending', dispenseController.getPendingDispense);

// POST /api/dispense/complete - ESP32 confirms pump shutoff and flow sensor measurement
router.post('/complete', dispenseController.completeDispense);

// GET /api/dispense/status/:id - Frontend polls real-time transaction status
router.get('/status/:id', dispenseController.getDispenseStatus);

// POST /api/dispense/emergency-stop - Emergency cutoff
router.post('/emergency-stop', dispenseController.emergencyStop);

module.exports = router;
