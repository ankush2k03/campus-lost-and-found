import mongoose from 'mongoose';
import { CLAIM_STATUSES, HANDOVER_METHODS } from '../config/constants.js';

const evidenceFileSchema = new mongoose.Schema(
  {
    storageKey: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    claimantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    evidence: {
      verificationAnswer: { type: String, required: true, trim: true, maxlength: 1000 },
      identificationMarks: { type: [String], default: [] },
      serialLast4Provided: { type: String, trim: true },
      serialMatchStatus: {
        type: String,
        enum: ['exact_match', 'not_matched', 'not_applicable'],
        default: 'not_applicable'
      },
      invoiceDocs: { type: [evidenceFileSchema], default: [] },
      proofImages: { type: [evidenceFileSchema], default: [] },
      notes: { type: String, trim: true, maxlength: 1000 }
    },
    status: { type: String, enum: CLAIM_STATUSES, default: 'pending', index: true },
    handoverMethod: { type: String, enum: HANDOVER_METHODS },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    escalatedReason: { type: String, trim: true, maxlength: 500 },
    handoverConfirmedByOwnerOrFinder: { type: Boolean, default: false },
    handoverConfirmedByClaimant: { type: Boolean, default: false },
    handoverConfirmedBySecurity: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// Prevent a student from spamming multiple active pending claims on the same item
claimSchema.index(
  { itemId: 1, claimantId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export const Claim = mongoose.model('Claim', claimSchema);
