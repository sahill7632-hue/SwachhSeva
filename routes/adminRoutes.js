const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  getAllComplaints,
  getDashboardStats,
  updateComplaintStatus,
  deleteComplaint,
  getAllUsers
} = require('../controllers/adminController');
const { exportPDF, exportExcel } = require('../controllers/reportController');

// All admin routes are protected and admin-only
router.use(protect, adminOnly);

router.get('/complaints', getAllComplaints);
router.get('/stats', getDashboardStats);
router.put('/complaints/:id', updateComplaintStatus);
router.delete('/complaints/:id', deleteComplaint);
router.get('/users', getAllUsers);

// Reports routes
router.get('/reports/pdf', exportPDF);
router.get('/reports/excel', exportExcel);

module.exports = router;
