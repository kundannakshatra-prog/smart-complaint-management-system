const express = require('express');
const mongoose = require('mongoose');
const {
  Complaint,
  VALID_CATEGORIES,
  VALID_STATUSES,
  generateComplaintId,
} = require('../models/Complaint');

const router = express.Router();

/**
 * Escapes special regular-expression characters in user search strings.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a MongoDB filter matching either a complaintId (e.g. CMP-AB12CD)
 * or a valid MongoDB ObjectId.
 */
function buildIdQuery(rawId) {
  const trimmed = String(rawId || '').trim();
  const normalized = trimmed.toUpperCase();

  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return { $or: [{ complaintId: normalized }, { _id: trimmed }] };
  }
  return { complaintId: normalized };
}

/**
 * Guard middleware: ensures MongoDB is connected before querying.
 */
router.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database connection is not active. Please check your MongoDB Atlas setup in backend/.env.',
    });
  }
  next();
});

/**
 * POST /api/complaints
 * Creates a new complaint in MongoDB with an auto-generated complaintId and initial status "Pending".
 */
router.post('/', async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and category are all required.',
      });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Allowed values: ${VALID_CATEGORIES.join(', ')}.`,
      });
    }

    // Retry briefly in the rare event of a complaintId collision.
    let savedComplaint = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const complaint = new Complaint({
          complaintId: generateComplaintId(),
          title,
          description,
          category,
          status: 'Pending',
        });
        savedComplaint = await complaint.save();
        break;
      } catch (err) {
        const isDuplicateComplaintId = err && err.code === 11000 && err.keyPattern && err.keyPattern.complaintId;
        if (!isDuplicateComplaintId || attempt === 2) {
          throw err;
        }
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      data: savedComplaint,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/complaints
 * Returns complaints filtered by optional query params (?status, ?category, ?search)
 * along with total dashboard counts across the collection.
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, category, search } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed values: ${VALID_STATUSES.join(', ')}.`,
        });
      }
      filter.status = status;
    }

    if (category && category !== 'All') {
      if (!VALID_CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: `Invalid category filter. Allowed values: ${VALID_CATEGORIES.join(', ')}.`,
        });
      }
      filter.category = category;
    }

    if (typeof search === 'string' && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ complaintId: regex }, { title: regex }, { description: regex }];
    }

    const [complaints, groupedCounts] = await Promise.all([
      Complaint.find(filter).sort({ createdAt: -1 }),
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const counts = {
      total: 0,
      pending: 0,
      inProgress: 0,
      resolved: 0,
    };

    for (const item of groupedCounts) {
      counts.total += item.count;
      if (item._id === 'Pending') counts.pending = item.count;
      if (item._id === 'In Progress') counts.inProgress = item.count;
      if (item._id === 'Resolved') counts.resolved = item.count;
    }

    return res.status(200).json({
      success: true,
      counts,
      data: complaints,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/complaints/:id
 * Fetches a single complaint by its unique complaintId (or MongoDB _id).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const rawId = req.params.id;
    if (!rawId || rawId.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Complaint ID is required.',
      });
    }

    const complaint = await Complaint.findOne(buildIdQuery(rawId));
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: `No complaint found with ID "${rawId.trim()}".`,
      });
    }

    return res.status(200).json({
      success: true,
      data: complaint,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/complaints/:id/status
 * Updates a complaint's status (Pending, In Progress, Resolved) and saves to MongoDB.
 */
router.patch('/:id/status', async (req, res, next) => {
  try {
    const rawId = req.params.id;
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'New status is required.',
      });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}.`,
      });
    }

    const updatedComplaint = await Complaint.findOneAndUpdate(
      buildIdQuery(rawId),
      { status },
      { new: true, runValidators: true }
    );

    if (!updatedComplaint) {
      return res.status(404).json({
        success: false,
        message: `No complaint found with ID "${rawId.trim()}".`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Complaint ${updatedComplaint.complaintId} updated to "${updatedComplaint.status}".`,
      data: updatedComplaint,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
