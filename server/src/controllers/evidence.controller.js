import {
  generateSignedEvidenceUrl,
  readPrivateEvidenceBuffer,
  verifySignedEvidenceParams
} from '../services/storage.service.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSignedEvidenceUrl = asyncHandler(async (req, res) => {
  const { fileKey } = req.query;
  const signedUrl = generateSignedEvidenceUrl(fileKey, 300);
  res.json({ signedUrl, expiresInSeconds: 300 });
});

export const downloadSignedEvidence = asyncHandler(async (req, res) => {
  const { key, expires, sig } = req.query;
  if (!verifySignedEvidenceParams({ key, expires, sig })) {
    throw new AppError('Invalid or expired signed evidence URL', 403);
  }

  const buffer = await readPrivateEvidenceBuffer(key);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, no-store');
  res.send(buffer);
});
