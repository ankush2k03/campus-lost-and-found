import mongoose from 'mongoose';
import { Claim } from '../models/Claim.js';
import { Item } from '../models/Item.js';
import { isSecurityOrAdmin } from '../middleware/authorize.js';
import { createNotification } from '../services/notification.service.js';
import { uploadPrivateEvidenceFile } from '../services/storage.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSerialLast4, hashSerialOrImei } from '../utils/crypto.js';

export const createClaim = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId).select(
    '+ownerEvidence.serialOrImeiHash +finderVerification.observedSerialHash'
  );
  if (!item) throw new AppError('Item not found', 404);

  if (String(item.postedBy) === String(req.user.id)) {
    throw new AppError('You cannot submit a claim on your own post', 400);
  }
  if (!['open', 'claim_pending', 'handed_to_security'].includes(item.status)) {
    throw new AppError(`Item is no longer open for claims (status: ${item.status})`, 400);
  }

  const existingPending = await Claim.findOne({
    itemId: item._id,
    claimantId: req.user.id,
    status: 'pending'
  });
  if (existingPending) {
    throw new AppError('You already have a pending claim on this item', 409);
  }

  const invoiceDocs = await Promise.all(
    (req.files?.invoiceDocs || []).map((file) =>
      uploadPrivateEvidenceFile(file, 'private/claim-invoices')
    )
  );
  const proofImages = await Promise.all(
    (req.files?.proofImages || []).map((file) =>
      uploadPrivateEvidenceFile(file, 'private/claim-proofs')
    )
  );

  const { verificationAnswer, identificationMarks, serialOrImei, notes } = req.body;

  let serialMatchStatus = 'not_applicable';
  const expectedHash =
    item.type === 'found'
      ? item.finderVerification?.observedSerialHash
      : item.ownerEvidence?.serialOrImeiHash;

  if (serialOrImei && expectedHash) {
    serialMatchStatus =
      hashSerialOrImei(serialOrImei) === expectedHash ? 'exact_match' : 'not_matched';
  }

  const claim = await Claim.create({
    itemId: item._id,
    claimantId: req.user.id,
    evidence: {
      verificationAnswer,
      identificationMarks,
      serialLast4Provided: getSerialLast4(serialOrImei),
      serialMatchStatus,
      invoiceDocs,
      proofImages,
      notes
    }
  });

  await createNotification({
    userId: item.postedBy,
    type: 'claim_received',
    title: 'New claim submitted',
    message: `A student submitted ownership evidence for "${item.title}".`,
    itemId: item._id,
    claimId: claim._id
  });

  res.status(201).json({ claim });
});

export const getClaimsForItem = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ itemId: req.item._id })
    .populate('claimantId', 'name email studentId')
    .sort({ createdAt: -1 });
  res.json({ claims });
});

export const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimantId: req.user.id })
    .populate('itemId', 'title type category status campusLocation')
    .sort({ createdAt: -1 });
  res.json({ claims });
});

export const decideClaim = asyncHandler(async (req, res) => {
  const { decision, handoverMethod, rejectionReason } = req.body;
  const claim = req.claim;
  const item = req.item;

  if (!['pending', 'escalated'].includes(claim.status)) {
    throw new AppError(`Claim has already been decided (${claim.status})`, 400);
  }

  const applyDecision = async (session = null) => {
    const opts = session ? { session } : {};
    claim.status = decision;
    claim.reviewedBy = req.user.id;
    claim.reviewedAt = new Date();

    if (decision === 'approved') {
      claim.handoverMethod = handoverMethod;
      await claim.save(opts);

      // Reject competing pending claims atomically
      await Claim.updateMany(
        { _id: { $ne: claim._id }, itemId: item._id, status: 'pending' },
        {
          $set: {
            status: 'rejected',
            rejectionReason: 'Another claim was approved for this item.',
            reviewedBy: req.user.id,
            reviewedAt: new Date()
          }
        },
        opts
      );

      item.status = 'claim_pending';
      await item.save(opts);
    } else {
      claim.rejectionReason = rejectionReason;
      await claim.save(opts);
    }
  };

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await applyDecision(session);
    });
  } catch (err) {
    // Fallback for standalone local MongoDB instances without replica-set transactions
    if (err?.code === 20 || /replica set|Transaction numbers/i.test(err?.message || '')) {
      await applyDecision(null);
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }

  await createNotification({
    userId: claim.claimantId,
    type: decision === 'approved' ? 'claim_approved' : 'claim_rejected',
    title: decision === 'approved' ? 'Claim approved' : 'Claim not approved',
    message:
      decision === 'approved'
        ? `Your claim for "${item.title}" was approved (${handoverMethod}).`
        : `Your claim for "${item.title}" was rejected: ${rejectionReason}`,
    itemId: item._id,
    claimId: claim._id
  });

  res.json({ claim });
});

export const confirmHandover = asyncHandler(async (req, res) => {
  const claim = req.claim;
  const item = req.item;

  if (claim.status !== 'approved') {
    throw new AppError('Handover can only be confirmed on an approved claim', 400);
  }

  if (isSecurityOrAdmin(req.user)) {
    claim.handoverConfirmedBySecurity = true;
  } else if (String(claim.claimantId) === String(req.user.id)) {
    claim.handoverConfirmedByClaimant = true;
  } else if (String(item.postedBy) === String(req.user.id)) {
    claim.handoverConfirmedByOwnerOrFinder = true;
  }

  const bothPartiesConfirmed =
    claim.handoverConfirmedByClaimant && claim.handoverConfirmedByOwnerOrFinder;

  if (claim.handoverConfirmedBySecurity || bothPartiesConfirmed) {
    item.status = 'resolved';
    item.resolvedAt = new Date();
    await item.save();
  }

  await claim.save();
  res.json({ claim, itemStatus: item.status });
});

export const escalateClaim = asyncHandler(async (req, res) => {
  const claim = req.claim;
  if (claim.status === 'rejected') {
    throw new AppError('Cannot escalate an already rejected claim; or contact security desk directly', 400);
  }
  claim.status = 'escalated';
  claim.escalatedReason = req.body.reason;
  await claim.save();
  res.json({ claim });
});
