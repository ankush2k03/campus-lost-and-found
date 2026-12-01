import { Item } from '../models/Item.js';

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

/**
 * Pure scoring function for comparing a target item against an opposite-type candidate.
 */
export function scoreCandidateMatch(sourceItem, candidate) {
  let score = 0;
  const reasons = [];

  if (sourceItem.category === candidate.category) {
    score += 30;
    reasons.push('same_category');
  }

  if (sourceItem.campusLocation?.building === candidate.campusLocation?.building) {
    score += 25;
    reasons.push('same_building');
  }

  const diffDays =
    Math.abs(new Date(sourceItem.dateTimeLostOrFound) - new Date(candidate.dateTimeLostOrFound)) /
    (1000 * 60 * 60 * 24);
  if (diffDays <= 3) {
    score += 15;
    reasons.push('within_3_days');
  }

  const sourceTokens = tokenize(`${sourceItem.title} ${sourceItem.description} ${sourceItem.brandModel || ''}`);
  const candTokens = tokenize(`${candidate.title} ${candidate.description} ${candidate.brandModel || ''}`);
  let overlap = 0;
  for (const token of sourceTokens) {
    if (candTokens.has(token)) overlap += 1;
  }
  if (overlap > 0) {
    score += Math.min(30, overlap * 10);
    reasons.push('keyword_overlap');
  }

  // Exact serial/IMEI hash match between ownerEvidence and finderVerification
  const ownerHash =
    sourceItem.type === 'lost'
      ? sourceItem.ownerEvidence?.serialOrImeiHash
      : candidate.ownerEvidence?.serialOrImeiHash;
  const finderHash =
    sourceItem.type === 'found'
      ? sourceItem.finderVerification?.observedSerialHash
      : candidate.finderVerification?.observedSerialHash;

  if (ownerHash && finderHash && ownerHash === finderHash) {
    score += 100;
    reasons.push('serial_exact_match');
  }

  return { score, reasons };
}

/**
 * Finds ranked opposite-type open items that likely correspond to `sourceItem`.
 */
export async function findPotentialMatches(sourceItem, limit = 5) {
  const oppositeType = sourceItem.type === 'lost' ? 'found' : 'lost';
  const windowMs = 7 * 24 * 60 * 60 * 1000;
  const targetTime = new Date(sourceItem.dateTimeLostOrFound).getTime();

  const candidates = await Item.find({
    _id: { $ne: sourceItem._id },
    type: oppositeType,
    category: sourceItem.category,
    status: { $in: ['open', 'handed_to_security'] },
    dateTimeLostOrFound: {
      $gte: new Date(targetTime - windowMs),
      $lte: new Date(targetTime + windowMs)
    }
  })
    .select('+ownerEvidence.serialOrImeiHash +finderVerification.observedSerialHash')
    .limit(50)
    .lean();

  return candidates
    .map((candidate) => {
      const { score, reasons } = scoreCandidateMatch(sourceItem, candidate);
      return {
        itemId: candidate._id,
        type: candidate.type,
        title: candidate.title,
        category: candidate.category,
        campusLocation: candidate.campusLocation,
        dateTimeLostOrFound: candidate.dateTimeLostOrFound,
        score,
        reasons
      };
    })
    .filter((m) => m.score >= 45)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
