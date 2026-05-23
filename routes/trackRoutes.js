const express = require('express');
const router = express.Router();
const { trackComplaint } = require('../controllers/trackController');

// Public route — no authentication required
router.get('/:complaintId', trackComplaint);

module.exports = router;
