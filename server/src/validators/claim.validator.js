import { z } from 'zod';
import { HANDOVER_METHODS } from '../config/constants.js';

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

const marksSchema = z.preprocess((val) => {
  const parsed = parseJsonIfString(val);
  if (Array.isArray(parsed)) return parsed;
  if (typeof parsed === 'string' && parsed.trim() !== '') {
    return parsed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}, z.array(z.string().trim().min(1).max(200)).max(10));

export const createClaimSchema = z.object({
  params: z.object({ itemId: z.string().min(1) }),
  body: z.object({
    verificationAnswer: z.string().trim().min(2).max(1000),
    identificationMarks: marksSchema.optional().default([]),
    serialOrImei: z.string().trim().min(4).max(64).optional(),
    notes: z.string().trim().max(1000).optional()
  })
});

export const claimDecisionSchema = z.object({
  params: z.object({ claimId: z.string().min(1) }),
  body: z
    .object({
      decision: z.enum(['approved', 'rejected']),
      handoverMethod: z.enum(HANDOVER_METHODS).optional(),
      rejectionReason: z.string().trim().max(500).optional()
    })
    .superRefine((data, ctx) => {
      if (data.decision === 'approved' && !data.handoverMethod) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['handoverMethod'],
          message: 'handoverMethod is required when approving a claim.'
        });
      }
      if (data.decision === 'rejected' && !data.rejectionReason) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rejectionReason'],
          message: 'Please provide a brief rejectionReason.'
        });
      }
    })
});

export const escalateClaimSchema = z.object({
  params: z.object({ claimId: z.string().min(1) }),
  body: z.object({
    reason: z.string().trim().min(10).max(500)
  })
});
