import { Router } from 'express';
import {
  confirmHandover,
  createClaim,
  decideClaim,
  escalateClaim,
  getClaimsForItem,
  getMyClaims
} from '../controllers/claim.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import {
  requireClaimParticipantOrSecurity,
  requireClaimReviewer,
  requireItemOwner
} from '../middleware/authorize.js';
import { claimRateLimiter } from '../middleware/rateLimiters.js';
import { uploadPrivateEvidence } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  claimDecisionSchema,
  createClaimSchema,
  escalateClaimSchema
} from '../validators/claim.validator.js';

// Mounted under /api/v1/items/:itemId/claims
export const itemClaimRouter = Router({ mergeParams: true });
itemClaimRouter.post(
  '/',
  claimRateLimiter,
  uploadPrivateEvidence,
  validate(createClaimSchema),
  createClaim
);
itemClaimRouter.get(
  '/',
  requireItemOwner({ allowSecurity: true }),
  getClaimsForItem
);

// Mounted under /api/v1/claims
const router = Router();
router.use(authenticate);

router.get('/me', getMyClaims);
router.patch('/:claimId/decision', requireClaimReviewer, validate(claimDecisionSchema), decideClaim);
router.post('/:claimId/confirm-handover', requireClaimParticipantOrSecurity, confirmHandover);
router.post(
  '/:claimId/escalate',
  requireClaimParticipantOrSecurity,
  validate(escalateClaimSchema),
  escalateClaim
);

export default router;
