import { Claim } from '../models/Claim.js';
import { Item } from '../models/Item.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeItem } from './item.controller.js';

export const getCustodyItems = asyncHandler(async (req, res) => {
  const items = await Item.find({ 'securityCustody.inCustody': true })
    .select('+ownerEvidence +finderVerification')
    .populate('postedBy', 'name email studentId')
    .sort({ 'securityCustody.receivedAt': -1 });

  res.json({
    items: items.map((item) => serializeItem(item, { includePrivate: true }))
  });
});

export const updateItemCustody = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).select('+ownerEvidence +finderVerification');
  if (!item) throw new AppError('Item not found', 404);

  const { inCustody, custodyTagNumber, deskLocation } = req.body;
  item.securityCustody = {
    inCustody,
    custodyTagNumber,
    deskLocation,
    receivedBy: req.user.id,
    receivedAt: new Date()
  };

  if (inCustody && item.status === 'open') {
    item.status = 'handed_to_security';
  }

  await item.save();
  res.json({ item: serializeItem(item, { includePrivate: true }) });
});

export const getEscalatedClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ status: 'escalated' })
    .populate('claimantId', 'name email studentId')
    .populate('itemId', 'title type category status campusLocation')
    .sort({ updatedAt: -1 });

  res.json({ claims });
});
