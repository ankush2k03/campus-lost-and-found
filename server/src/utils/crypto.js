import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Normalizes serial/IMEI strings (strips spaces/hyphens, uppercases) before hashing
 * so matching works reliably even with formatting differences.
 */
export function normalizeSerial(serialOrImei) {
  return String(serialOrImei || '')
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase();
}

export function hashSerialOrImei(serialOrImei) {
  const normalized = normalizeSerial(serialOrImei);
  if (!normalized) return undefined;
  return crypto
    .createHmac('sha256', env.serialHashPepper)
    .update(normalized)
    .digest('hex');
}

export function getSerialLast4(serialOrImei) {
  const normalized = normalizeSerial(serialOrImei);
  if (!normalized) return undefined;
  return normalized.slice(-4);
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
