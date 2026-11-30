const mongoose = require('mongoose');

const joinRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      maxlength: [500, 'Message cannot exceed 500 characters'],
      default: '',
    },
    skillsOffered: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Withdrawn'],
      default: 'Pending',
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'JoinRequests',
  }
);

joinRequestSchema.index({ leader: 1, status: 1, createdAt: -1 });
joinRequestSchema.index({ applicant: 1, status: 1, createdAt: -1 });
joinRequestSchema.index({ project: 1, applicant: 1, status: 1 });

module.exports = mongoose.model('JoinRequest', joinRequestSchema);
