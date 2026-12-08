const crypto = require('crypto');
const mongoose = require('mongoose');

const VALID_CATEGORIES = ['Technical', 'Maintenance', 'Billing', 'Other'];
const VALID_STATUSES = ['Pending', 'In Progress', 'Resolved'];

/**
 * Generates a readable, unique complaint identifier (e.g. CMP-8F3K2A).
 */
function generateComplaintId() {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CMP-${randomPart}`;
}

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      default: generateComplaintId,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required.'],
      trim: true,
      minlength: [3, 'Complaint title must be at least 3 characters long.'],
      maxlength: [150, 'Complaint title cannot exceed 150 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required.'],
      trim: true,
      minlength: [10, 'Complaint description must be at least 10 characters long.'],
      maxlength: [2000, 'Complaint description cannot exceed 2000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Complaint category is required.'],
      enum: {
        values: VALID_CATEGORIES,
        message: `Category must be one of: ${VALID_CATEGORIES.join(', ')}.`,
      },
    },
    status: {
      type: String,
      enum: {
        values: VALID_STATUSES,
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}.`,
      },
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ status: 1, category: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = {
  Complaint,
  VALID_CATEGORIES,
  VALID_STATUSES,
  generateComplaintId,
};
