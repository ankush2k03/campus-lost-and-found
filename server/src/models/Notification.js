import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['potential_match', 'claim_received', 'claim_approved', 'claim_rejected', 'handover_completed'],
      required: true
    },
    title: { type: String, required: true, maxlength: 150 },
    message: { type: String, required: true, maxlength: 500 },
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    claimId: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim' },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Notification = mongoose.model('Notification', notificationSchema);
