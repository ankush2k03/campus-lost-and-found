import { Router } from 'express';
import {
  addItemEvidence,
  archiveItem,
  createItem,
  getItemById,
  getItemMatches,
  listItems,
  updateItem
} from '../controllers/item.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireItemOwner } from '../middleware/authorize.js';
import { uploadItemFiles, uploadPrivateEvidence } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createItemSchema,
  listItemsQuerySchema,
  updateItemSchema
} from '../validators/item.validator.js';
import { itemClaimRouter } from './claim.routes.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listItemsQuerySchema), listItems);
router.post('/', uploadItemFiles, validate(createItemSchema), createItem);
router.get('/:id', getItemById);
router.patch('/:id', requireItemOwner({ allowSecurity: false }), validate(updateItemSchema), updateItem);
router.post('/:id/evidence', requireItemOwner({ allowSecurity: false }), uploadPrivateEvidence, addItemEvidence);
router.get('/:id/matches', requireItemOwner({ allowSecurity: true }), getItemMatches);
router.delete('/:id', requireItemOwner({ allowSecurity: false }), archiveItem);

// Nested claims routes: /api/v1/items/:itemId/claims
router.use('/:itemId/claims', itemClaimRouter);

export default router;
