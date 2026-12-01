import { Router } from 'express';
import {
  getCustodyItems,
  getEscalatedClaims,
  updateItemCustody
} from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { custodyUpdateSchema } from '../validators/admin.validator.js';

const router = Router();

router.use(authenticate, requireRole('security_staff', 'admin'));

router.get('/custody-items', getCustodyItems);
router.patch('/items/:id/custody', validate(custodyUpdateSchema), updateItemCustody);
router.get('/claims/escalated', getEscalatedClaims);

export default router;
