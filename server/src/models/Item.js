import mongoose from 'mongoose';
import {
  CAMPUS_BUILDINGS,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  ITEM_TYPES
} from '../config/constants.js';

const storedFileSchema = new mongoose.Schema(
  {
    storageKey: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const publicImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    storageKey: { type: String, required: true }
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ITEM_TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    category: { type: String, enum: ITEM_CATEGORIES, required: true, index: true },
    brandModel: { type: String, trim: true, maxlength: 100 },
    campusLocation: {
      building: { type: String, enum: CAMPUS_BUILDINGS, required: true, index: true },
      areaDetail: { type: String, trim: true, maxlength: 120 }
    },
    dateTimeLostOrFound: { type: Date, required: true, index: true },
    publicImages: { type: [publicImageSchema], default: [] },
    status: { type: String, enum: ITEM_STATUSES, default: 'open', index: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // Visible question shown to potential claimants for FOUND posts
    verificationPrompt: { type: String, trim: true, maxlength: 300 },

    // Private evidence provided by owner on LOST items (never exposed in public feed)
    ownerEvidence: {
      type: new mongoose.Schema(
        {
          identificationMarks: { type: [String], default: [] },
          serialOrImeiHash: { type: String },
          serialLast4: { type: String },
          invoiceDocs: { type: [storedFileSchema], default: [] },
          ownershipPhotos: { type: [storedFileSchema], default: [] }
        },
        { _id: false }
      ),
      select: false
    },

    // Private notes recorded by finder on FOUND items
    finderVerification: {
      type: new mongoose.Schema(
        {
          hiddenIdentificationNotes: { type: String, trim: true, maxlength: 1000 },
          observedSerialHash: { type: String },
          observedSerialLast4: { type: String }
        },
        { _id: false }
      ),
      select: false
    },

    securityCustody: {
      inCustody: { type: Boolean, default: false },
      custodyTagNumber: { type: String, trim: true },
      deskLocation: { type: String, trim: true },
      receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      receivedAt: { type: Date }
    },

    resolvedAt: { type: Date }
  },
  { timestamps: true }
);

itemSchema.index({ title: 'text', description: 'text', brandModel: 'text' });

export const Item = mongoose.model('Item', itemSchema);
