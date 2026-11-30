const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema(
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
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    roleOffered: {
      type: String,
      trim: true,
      default: 'Team Member',
    },
    message: {
      type: String,
      maxlength: [500, 'Message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Declined', 'Cancelled'],
      default: 'Pending',
    },
    respondedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'Invitations',
  }
);

invitationSchema.index({ recipient: 1, status: 1, createdAt: -1 });
invitationSchema.index({ sender: 1, createdAt: -1 });
invitationSchema.index({ project: 1, recipient: 1, status: 1 });

module.exports = mongoose.model('Invitation', invitationSchema);
