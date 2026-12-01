import { Item } from '../models/Item.js';
import { isSecurityOrAdmin } from '../middleware/authorize.js';
import { findPotentialMatches } from '../services/matching.service.js';
import {
  uploadPrivateEvidenceFile,
  uploadPublicImage
} from '../services/storage.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSerialLast4, hashSerialOrImei } from '../utils/crypto.js';

/**
 * Strips all private ownership evidence & finder hidden notes before public responses.
 */
export function serializeItem(itemDoc, { includePrivate = false } = {}) {
  const obj = typeof itemDoc.toObject === 'function' ? itemDoc.toObject() : { ...itemDoc };

  const publicView = {
    id: obj._id,
    type: obj.type,
    title: obj.title,
    description: obj.description,
    category: obj.category,
    brandModel: obj.brandModel,
    campusLocation: obj.campusLocation,
    dateTimeLostOrFound: obj.dateTimeLostOrFound,
    publicImages: obj.publicImages || [],
    status: obj.status,
    postedBy: obj.postedBy,
    verificationPrompt: obj.verificationPrompt,
    securityCustody: obj.securityCustody,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt
  };

  if (includePrivate) {
    if (obj.ownerEvidence) {
      publicView.ownerEvidence = {
        identificationMarks: obj.ownerEvidence.identificationMarks || [],
        serialLast4: obj.ownerEvidence.serialLast4,
        invoiceDocs: obj.ownerEvidence.invoiceDocs || [],
        ownershipPhotos: obj.ownerEvidence.ownershipPhotos || []
      };
    }
    if (obj.finderVerification) {
      publicView.finderVerification = {
        hiddenIdentificationNotes: obj.finderVerification.hiddenIdentificationNotes,
        observedSerialLast4: obj.finderVerification.observedSerialLast4
      };
    }
  }

  return publicView;
}

async function processUploadedEvidence(files = {}) {
  const publicImages = await Promise.all(
    (files.publicImages || []).map((file) => uploadPublicImage(file))
  );
  const invoiceDocs = await Promise.all(
    (files.invoiceDocs || []).map((file) =>
      uploadPrivateEvidenceFile(file, 'private/invoices')
    )
  );
  const ownershipPhotos = await Promise.all(
    (files.ownershipPhotos || []).map((file) =>
      uploadPrivateEvidenceFile(file, 'private/ownership-photos')
    )
  );
  return { publicImages, invoiceDocs, ownershipPhotos };
}

export const listItems = asyncHandler(async (req, res) => {
  const { type, category, building, status, mine, q, page, limit } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (building) filter['campusLocation.building'] = building;
  if (mine === 'true') {
    filter.postedBy = req.user.id;
    if (status) filter.status = status;
  } else {
    filter.status = status || { $in: ['open', 'claim_pending', 'handed_to_security'] };
  }
  if (q) filter.$text = { $search: q };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('postedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter)
  ]);

  res.json({
    items: items.map((item) => serializeItem(item, { includePrivate: false })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
});

export const createItem = asyncHandler(async (req, res) => {
  const {
    type,
    title,
    description,
    category,
    brandModel,
    campusLocation,
    dateTimeLostOrFound,
    verificationPrompt,
    ownerEvidence,
    finderVerification
  } = req.body;

  const { publicImages, invoiceDocs, ownershipPhotos } = await processUploadedEvidence(req.files);

  const itemPayload = {
    type,
    title,
    description,
    category,
    brandModel,
    campusLocation,
    dateTimeLostOrFound,
    publicImages,
    verificationPrompt,
    postedBy: req.user.id
  };

  if (type === 'lost') {
    itemPayload.ownerEvidence = {
      identificationMarks: ownerEvidence?.identificationMarks || [],
      serialOrImeiHash: hashSerialOrImei(ownerEvidence?.serialOrImei),
      serialLast4: getSerialLast4(ownerEvidence?.serialOrImei),
      invoiceDocs,
      ownershipPhotos
    };
  } else {
    itemPayload.finderVerification = {
      hiddenIdentificationNotes: finderVerification?.hiddenIdentificationNotes,
      observedSerialHash: hashSerialOrImei(finderVerification?.observedSerialOrImei),
      observedSerialLast4: getSerialLast4(finderVerification?.observedSerialOrImei)
    };
  }

  const item = await Item.create(itemPayload);
  const potentialMatches = await findPotentialMatches(item);

  res.status(201).json({
    item: serializeItem(item, { includePrivate: true }),
    potentialMatches
  });
});

export const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id)
    .select('+ownerEvidence +finderVerification')
    .populate('postedBy', 'name role');

  if (!item) throw new AppError('Item not found', 404);

  const canViewPrivate =
    String(item.postedBy?._id || item.postedBy) === String(req.user.id) ||
    isSecurityOrAdmin(req.user);

  res.json({ item: serializeItem(item, { includePrivate: canViewPrivate }) });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = req.item;
  const updatable = ['title', 'description', 'brandModel', 'campusLocation', 'status', 'verificationPrompt'];
  for (const field of updatable) {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  }

  if (item.type === 'lost' && req.body.ownerEvidence) {
    item.ownerEvidence = item.ownerEvidence || {};
    if (req.body.ownerEvidence.identificationMarks) {
      item.ownerEvidence.identificationMarks = req.body.ownerEvidence.identificationMarks;
    }
    if (req.body.ownerEvidence.serialOrImei) {
      item.ownerEvidence.serialOrImeiHash = hashSerialOrImei(req.body.ownerEvidence.serialOrImei);
      item.ownerEvidence.serialLast4 = getSerialLast4(req.body.ownerEvidence.serialOrImei);
    }
  }

  if (item.type === 'found' && req.body.finderVerification) {
    item.finderVerification = item.finderVerification || {};
    if (req.body.finderVerification.hiddenIdentificationNotes !== undefined) {
      item.finderVerification.hiddenIdentificationNotes =
        req.body.finderVerification.hiddenIdentificationNotes;
    }
    if (req.body.finderVerification.observedSerialOrImei) {
      item.finderVerification.observedSerialHash = hashSerialOrImei(
        req.body.finderVerification.observedSerialOrImei
      );
      item.finderVerification.observedSerialLast4 = getSerialLast4(
        req.body.finderVerification.observedSerialOrImei
      );
    }
  }

  await item.save();
  res.json({ item: serializeItem(item, { includePrivate: true }) });
});

export const addItemEvidence = asyncHandler(async (req, res) => {
  const item = req.item;
  if (item.type !== 'lost') {
    throw new AppError('Ownership invoice/photo evidence is attached to lost item reports', 400);
  }

  const { invoiceDocs, ownershipPhotos } = await processUploadedEvidence(req.files);
  item.ownerEvidence = item.ownerEvidence || {};
  item.ownerEvidence.invoiceDocs = [...(item.ownerEvidence.invoiceDocs || []), ...invoiceDocs];
  item.ownerEvidence.ownershipPhotos = [
    ...(item.ownerEvidence.ownershipPhotos || []),
    ...ownershipPhotos
  ];

  await item.save();
  res.json({ item: serializeItem(item, { includePrivate: true }) });
});

export const getItemMatches = asyncHandler(async (req, res) => {
  const matches = await findPotentialMatches(req.item);
  res.json({ matches });
});

export const archiveItem = asyncHandler(async (req, res) => {
  const item = req.item;
  item.status = 'archived';
  await item.save();
  res.json({ message: 'Item archived successfully' });
});
