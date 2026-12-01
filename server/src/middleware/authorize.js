import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { AppError } from '../utils/AppError.js';

export function isSecurityOrAdmin(user) {
  return user?.role === 'security_staff' || user?.role === 'admin';
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient permissions', 403));
    }
    return next();
  };
}

/**
 * Loads item by :id or :itemId and verifies owner (or optional security_staff/admin).
 */
export function requireItemOwner({ allowSecurity = false } = {}) {
  return async (req, res, next) => {
    try {
      const itemId = req.params.id || req.params.itemId;
      const item = await Item.findById(itemId).select('+ownerEvidence +finderVerification');
      if (!item) return next(new AppError('Item not found', 404));

      const isOwner = String(item.postedBy) === String(req.user.id);
      const isPrivileged = req.user.role === 'admin' || (allowSecurity && isSecurityOrAdmin(req.user));

      if (!isOwner && !isPrivileged) {
        return next(new AppError('Forbidden: you do not own this item post', 403));
      }

      req.item = item;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Ensures only the item poster or campus security/admin can review a claim decision.
 */
export async function requireClaimReviewer(req, res, next) {
  try {
    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return next(new AppError('Claim not found', 404));

    const item = await Item.findById(claim.itemId);
    if (!item) return next(new AppError('Associated item not found', 404));

    const isItemPoster = String(item.postedBy) === String(req.user.id);
    if (!isItemPoster && !isSecurityOrAdmin(req.user)) {
      return next(new AppError('Forbidden: only the item poster or campus security can review this claim', 403));
    }

    req.claim = claim;
    req.item = item;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Ensures only the claimant, the item poster, or campus security/admin can view/act on a claim.
 */
export async function requireClaimParticipantOrSecurity(req, res, next) {
  try {
    const claim = await Claim.findById(req.params.claimId);
    if (!claim) return next(new AppError('Claim not found', 404));

    const item = await Item.findById(claim.itemId);
    if (!item) return next(new AppError('Associated item not found', 404));

    const isClaimant = String(claim.claimantId) === String(req.user.id);
    const isItemPoster = String(item.postedBy) === String(req.user.id);

    if (!isClaimant && !isItemPoster && !isSecurityOrAdmin(req.user)) {
      return next(new AppError('Forbidden: not a participant in this claim', 403));
    }

    req.claim = claim;
    req.item = item;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Authorizes short-lived signed URL generation for private invoices & ownership proof files.
 */
export async function authorizeEvidenceAccess(req, res, next) {
  try {
    const { resourceType, resourceId, fileKey } = req.query;
    if (!resourceType || !resourceId || !fileKey) {
      return next(new AppError('resourceType, resourceId, and fileKey query params are required', 400));
    }

    if (resourceType === 'item') {
      const item = await Item.findById(resourceId).select('+ownerEvidence');
      if (!item) return next(new AppError('Item not found', 404));

      const hasKey = [
        ...(item.ownerEvidence?.invoiceDocs || []),
        ...(item.ownerEvidence?.ownershipPhotos || [])
      ].some((doc) => doc.storageKey === fileKey);

      if (!hasKey) return next(new AppError('Evidence file not found on item', 404));

      const isOwner = String(item.postedBy) === String(req.user.id);
      if (!isOwner && !isSecurityOrAdmin(req.user)) {
        return next(new AppError('Forbidden: private item evidence access denied', 403));
      }
      return next();
    }

    if (resourceType === 'claim') {
      const claim = await Claim.findById(resourceId);
      if (!claim) return next(new AppError('Claim not found', 404));

      const hasKey = [
        ...(claim.evidence?.invoiceDocs || []),
        ...(claim.evidence?.proofImages || [])
      ].some((doc) => doc.storageKey === fileKey);

      if (!hasKey) return next(new AppError('Evidence file not found on claim', 404));

      const item = await Item.findById(claim.itemId);
      const isClaimant = String(claim.claimantId) === String(req.user.id);
      const isItemPoster = item && String(item.postedBy) === String(req.user.id);

      if (!isClaimant && !isItemPoster && !isSecurityOrAdmin(req.user)) {
        return next(new AppError('Forbidden: private claim evidence access denied', 403));
      }
      return next();
    }

    return next(new AppError('Invalid resourceType; expected item or claim', 400));
  } catch (err) {
    return next(err);
  }
}
