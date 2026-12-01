import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

const LOCAL_UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');

function buildStorageKey(prefix, originalName) {
  const safeName = String(originalName || 'file')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-80);
  return `${prefix}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
}

/**
 * Uploads public item photos (e.g., S3 public/CDN prefix or Cloudinary public upload).
 */
export async function uploadPublicImage(file) {
  const storageKey = buildStorageKey('public/items', file.originalname);
  if (env.storageProvider === 'local') {
    const dest = path.join(LOCAL_UPLOAD_ROOT, storageKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, file.buffer);
  }
  // TODO: Replace URL builder with S3/Cloudinary CDN URL in production
  return {
    storageKey,
    url: `/uploads/${storageKey}`
  };
}

/**
 * Uploads sensitive proof-of-ownership files (invoices, IDs, ownership photos)
 * into a private prefix that is NEVER directly exposed without a signed URL.
 */
export async function uploadPrivateEvidenceFile(file, folder = 'private/evidence') {
  const storageKey = buildStorageKey(folder, file.originalname);
  if (env.storageProvider === 'local') {
    const dest = path.join(LOCAL_UPLOAD_ROOT, storageKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, file.buffer);
  }
  return {
    storageKey,
    fileName: file.originalname,
    mimeType: file.mimetype,
    uploadedAt: new Date()
  };
}

/**
 * Generates a short-lived HMAC-signed URL (5 minutes) for private evidence access.
 * Swap with AWS S3 getSignedUrl() or Cloudinary private_download_url() in production.
 */
export function generateSignedEvidenceUrl(storageKey, ttlSeconds = 300) {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${storageKey}:${expiresAt}`;
  const sig = crypto
    .createHmac('sha256', env.evidenceSigningSecret)
    .update(payload)
    .digest('hex');

  const params = new URLSearchParams({
    key: storageKey,
    expires: String(expiresAt),
    sig
  });
  return `/api/v1/evidence/download?${params.toString()}`;
}

export function verifySignedEvidenceParams({ key, expires, sig }) {
  if (!key || !expires || !sig) return false;
  const expiresNum = Number(expires);
  if (!Number.isFinite(expiresNum) || Math.floor(Date.now() / 1000) > expiresNum) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.evidenceSigningSecret)
    .update(`${key}:${expiresNum}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(sig));
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function readPrivateEvidenceBuffer(storageKey) {
  const resolved = path.resolve(LOCAL_UPLOAD_ROOT, storageKey);
  if (!resolved.startsWith(LOCAL_UPLOAD_ROOT)) {
    throw new Error('Invalid storage key path');
  }
  return fs.readFile(resolved);
}
