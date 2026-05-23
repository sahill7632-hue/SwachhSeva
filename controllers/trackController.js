const Complaint = require('../models/Complaint');

// @desc    Track complaint by complaint ID (public, no auth required)
// @route   GET /api/track/:complaintId
// @access  Public
const trackComplaint = async (req, res) => {
  try {
    const { complaintId } = req.params;

    if (!complaintId || complaintId.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Complaint ID (e.g., SSC-260520-1234).'
      });
    }

    const complaint = await Complaint.findOne({
      complaintId: complaintId.trim().toUpperCase()
    });

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'No complaint found with this ID. Please check and try again.'
      });
    }

    // Return sanitized public data (no user PII)
    res.status(200).json({
      success: true,
      complaint: {
        complaintId: complaint.complaintId,
        category: complaint.category,
        description: complaint.description,
        location: complaint.location,
        area: complaint.area,
        ward: complaint.ward,
        status: complaint.status,
        priority: complaint.priority,
        adminRemarks: complaint.adminRemarks || '',
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        resolvedAt: complaint.resolvedAt
      }
    });
  } catch (error) {
    console.error('Track Complaint Error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

module.exports = { trackComplaint };
