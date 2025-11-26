import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  photo: {
    type: String,
    default: null
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  urgency: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    required: true,
    default: 'Medium'
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['Pipe', 'Tap', 'Meter', 'Street', 'Other'],
    required: true,
    default: 'Pipe'
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved', 'Cancelled'],
    default: 'Pending'
  },
  reportedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient querying
reportSchema.index({ status: 1, reportedAt: -1 });
reportSchema.index({ urgency: 1, status: 1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
