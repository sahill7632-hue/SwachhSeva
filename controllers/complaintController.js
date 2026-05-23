const Complaint = require('../models/Complaint');
const path = require('path');
const fs = require('fs');
const { sendComplaintConfirmation } = require('../config/emailService');

// @desc    Submit a new complaint
// @route   POST /api/complaints
// @access  Private (User)
const submitComplaint = async (req, res) => {
  try {
    const { description, location, area, ward, category, priority } = req.body;

    if (!description || !location) {
      // Remove uploaded file if validation fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ success: false, message: 'Description and location are required.' });
    }

    const complaintData = {
      user: req.user._id,
      description: description.trim(),
      location: location.trim(),
      area: area ? area.trim() : req.user.area || '',
      ward: ward ? ward.trim() : req.user.ward || '',
      category: category || 'Other',
      priority: priority || 'Medium',
      image: req.file ? `/uploads/${req.file.filename}` : null
    };

    const complaint = await Complaint.create(complaintData);

    // Send confirmation email asynchronously (non-blocking)
    if (req.user && req.user.email) {
      sendComplaintConfirmation(
        req.user.email,
        req.user.name,
        complaint.complaintId,
        complaint.description,
        complaint.category,
        complaint.location
      ).catch(err => console.error('Error sending confirmation email:', err));
    }

    res.status(201).json({
      success: true,
      message: `Complaint submitted successfully! Your Complaint ID is: ${complaint.complaintId}`,
      complaint: {
        id: complaint._id,
        complaintId: complaint.complaintId,
        description: complaint.description,
        location: complaint.location,
        area: complaint.area,
        ward: complaint.ward,
        category: complaint.category,
        priority: complaint.priority,
        image: complaint.image,
        status: complaint.status,
        createdAt: complaint.createdAt
      }
    });
  } catch (error) {
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

// @desc    Get all complaints of logged in user
// @route   GET /api/complaints/my
// @access  Private (User)
const getMyComplaints = async (req, res) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 10 } = req.query;

    const query = { user: req.user._id };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Complaint.countDocuments(query);
    const complaints = await Complaint.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('user', 'name email phone');

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      complaints
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get single complaint by ID
// @route   GET /api/complaints/:id
// @access  Private (User)
const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findOne({
      $or: [
        { _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null },
        { complaintId: req.params.id }
      ],
      user: req.user._id
    }).populate('user', 'name email phone');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    res.status(200).json({ success: true, complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { submitComplaint, getMyComplaints, getComplaintById };
