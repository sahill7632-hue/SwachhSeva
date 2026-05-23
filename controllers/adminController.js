const Complaint = require('../models/Complaint');
const User = require('../models/User');
const fs = require('fs');
const path = require('path');
const { sendStatusUpdate } = require('../config/emailService');

// @desc    Get all complaints (Admin)
// @route   GET /api/admin/complaints
// @access  Private (Admin)
const getAllComplaints = async (req, res) => {
  try {
    const { status, area, ward, startDate, endDate, page = 1, limit = 15 } = req.query;

    const query = {};

    if (status && status !== 'all') query.status = status;
    if (area) query.area = { $regex: area, $options: 'i' };
    if (ward) query.ward = { $regex: ward, $options: 'i' };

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
      .populate('user', 'name email phone ward area');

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

// @desc    Get dashboard statistics (Admin)
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [total, pending, inProgress, resolved, rejected, todayCount, totalUsers] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: 'Pending' }),
      Complaint.countDocuments({ status: 'In Progress' }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: 'Rejected' }),
      Complaint.countDocuments({ createdAt: { $gte: today, $lte: todayEnd } }),
      User.countDocuments({ role: 'user' })
    ]);

    // Complaints by area (top 5)
    const byArea = await Complaint.aggregate([
      { $match: { area: { $ne: '' } } },
      { $group: { _id: '$area', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Complaints by category
    const byCategory = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Last 7 days trend
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const dEnd = new Date(d);
      dEnd.setHours(23, 59, 59, 999);
      const count = await Complaint.countDocuments({ createdAt: { $gte: d, $lte: dEnd } });
      last7Days.push({
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        count
      });
    }

    res.status(200).json({
      success: true,
      stats: {
        total,
        pending,
        inProgress,
        resolved,
        rejected,
        todayCount,
        totalUsers,
        byArea,
        byCategory,
        last7Days
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Update complaint status (Admin)
// @route   PUT /api/admin/complaints/:id
// @access  Private (Admin)
const updateComplaintStatus = async (req, res) => {
  try {
    const { status, adminRemarks, priority } = req.body;

    const validStatuses = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const oldStatus = complaint.status;

    if (status) complaint.status = status;
    if (adminRemarks !== undefined) complaint.adminRemarks = adminRemarks;
    if (priority) complaint.priority = priority;

    await complaint.save();

    const updated = await Complaint.findById(complaint._id).populate('user', 'name email phone');

    // Send email notification on status change
    if (status && oldStatus !== status && updated.user && updated.user.email) {
      sendStatusUpdate(
        updated.user.email,
        updated.user.name,
        updated.complaintId,
        oldStatus,
        updated.status,
        adminRemarks
      ).catch(err => console.error('Error sending status update email:', err));
    }

    res.status(200).json({
      success: true,
      message: `Complaint status updated to "${complaint.status}" successfully.`,
      complaint: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Delete complaint (Admin)
// @route   DELETE /api/admin/complaints/:id
// @access  Private (Admin)
const deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    // Delete associated image
    if (complaint.image) {
      const imagePath = path.join(__dirname, '..', complaint.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Complaint.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Complaint deleted successfully.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get all registered users (Admin)
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, total: users.length, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllComplaints, getDashboardStats, updateComplaintStatus, deleteComplaint, getAllUsers };
