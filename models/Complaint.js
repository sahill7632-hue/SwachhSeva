const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const ComplaintSchema = new mongoose.Schema({
  complaintId: {
    type: String,
    unique: true,
    default: () => {
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const random = Math.floor(1000 + Math.random() * 9000);
      return `SSC-${year}${month}${day}-${random}`;
    }
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: {
    type: String,
    required: [true, 'Complaint description is required'],
    minlength: [10, 'Description must be at least 10 characters'],
    maxlength: [500, 'Description cannot exceed 500 characters'],
    trim: true
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [200, 'Location cannot exceed 200 characters']
  },
  area: {
    type: String,
    trim: true,
    default: ''
  },
  ward: {
    type: String,
    trim: true,
    default: ''
  },
  category: {
    type: String,
    enum: ['Garbage Not Collected', 'Overflowing Dustbin', 'Illegal Dumping', 'Drainage Issue', 'Street Cleaning', 'Other'],
    default: 'Other'
  },
  image: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
    default: 'Pending'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  adminRemarks: {
    type: String,
    default: '',
    maxlength: [300, 'Remarks cannot exceed 300 characters']
  },
  resolvedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Set resolvedAt when status changes to Resolved
ComplaintSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status === 'Resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Complaint', ComplaintSchema);
