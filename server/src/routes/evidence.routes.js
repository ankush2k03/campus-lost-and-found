import { Router } from 'express';
import {
  downloadSignedEvidence,
  getSignedEvidenceUrl
} from '../controllers/evidence.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeEvidenceAccess } from '../middleware/authorize.js';

const router = Router();

router.get('/signed-url', authenticate, authorizeEvidenceAccess, getSignedEvidenceUrl);
router.get('/download', downloadSignedEvidence);

export default router;
