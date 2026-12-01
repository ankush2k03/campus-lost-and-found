import { z } from 'zod';
import {
  CAMPUS_BUILDINGS,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  ITEM_TYPES
} from '../config/constants.js';

function parseJsonIfString(val) {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
  }
  return val;
}

const stringArrayPreprocess = z.preprocess((val) => {
  const parsed = parseJsonIfString(val);
  if (Array.isArray(parsed)) return parsed;
  if (typeof parsed === 'string' && parsed.trim() !== '') {
    return parsed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}, z.array(z.string().trim().min(1).max(200)).max(10));

const campusLocationSchema = z.preprocess(
  parseJsonIfString,
  z.object({
    building: z.enum(CAMPUS_BUILDINGS),
    areaDetail: z.string().trim().max(120).optional()
  })
);

const ownerEvidenceInputSchema = z.preprocess(
  parseJsonIfString,
  z.object({
    identificationMarks: stringArrayPreprocess.optional().default([]),
    serialOrImei: z.string().trim().min(4).max(64).optional()
  })
);

const finderVerificationInputSchema = z.preprocess(
  parseJsonIfString,
  z.object({
    hiddenIdentificationNotes: z.string().trim().max(1000).optional(),
    observedSerialOrImei: z.string().trim().min(4).max(64).optional()
  })
);

export const createItemSchema = z.object({
  body: z
    .object({
      type: z.enum(ITEM_TYPES),
      title: z.string().trim().min(3).max(120),
      description: z.string().trim().min(10).max(1500),
      category: z.enum(ITEM_CATEGORIES),
      brandModel: z.string().trim().max(100).optional(),
      campusLocation: campusLocationSchema,
      dateTimeLostOrFound: z.coerce.date(),
      verificationPrompt: z.string().trim().max(300).optional(),
      ownerEvidence: ownerEvidenceInputSchema.optional(),
      finderVerification: finderVerificationInputSchema.optional()
    })
    .superRefine((data, ctx) => {
      // Prevent leaking long numeric ID card numbers in public descriptions
      if (data.category === 'id_cards' && /\b\d{8,}\b/.test(data.description)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['description'],
          message:
            'Do not include full ID card numbers in the public description; put identifying details in private evidence instead.'
        });
      }
      if (data.type === 'found' && !data.verificationPrompt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['verificationPrompt'],
          message: 'Found item posts should include a verificationPrompt question for claimants.'
        });
      }
    })
});

export const updateItemSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(1500).optional(),
    brandModel: z.string().trim().max(100).optional(),
    campusLocation: campusLocationSchema.optional(),
    status: z.enum(['open', 'archived']).optional(),
    verificationPrompt: z.string().trim().max(300).optional(),
    ownerEvidence: ownerEvidenceInputSchema.optional(),
    finderVerification: finderVerificationInputSchema.optional()
  })
});

export const listItemsQuerySchema = z.object({
  query: z.object({
    type: z.enum(ITEM_TYPES).optional(),
    category: z.enum(ITEM_CATEGORIES).optional(),
    building: z.enum(CAMPUS_BUILDINGS).optional(),
    status: z.enum(ITEM_STATUSES).optional(),
    mine: z.enum(['true', 'false']).optional(),
    q: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
  })
});
