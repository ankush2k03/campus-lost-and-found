import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');
const darkEnvPath = path.join(serverRoot, 'dark.env');
const defaultEnvPath = path.join(serverRoot, '.env');

if (fs.existsSync(darkEnvPath)) {
  dotenv.config({ path: darkEnvPath });
} else if (fs.existsSync(defaultEnvPath)) {
  dotenv.config({ path: defaultEnvPath });
} else {
  dotenv.config();
}

const isProd = process.env.NODE_ENV === 'production';

function getEnv(name, fallback) {
  const value = process.env[name];
  if (value && value.trim() !== '') return value;
  if (isProd || fallback === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientUrl: getEnv('CLIENT_URL', 'http://localhost:5173'),
  mongoUri: getEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/campus_lost_and_found'),
  jwtAccessSecret: getEnv('JWT_ACCESS_SECRET', 'dev-access-secret-change-in-prod'),
  jwtRefreshSecret: getEnv('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-in-prod'),
  jwtAccessExpiresIn: getEnv('JWT_ACCESS_EXPIRES_IN', '15m'),
  jwtRefreshExpiresIn: getEnv('JWT_REFRESH_EXPIRES_IN', '7d'),
  allowedEmailDomain: getEnv('ALLOWED_EMAIL_DOMAIN', 'college.edu').toLowerCase(),
  serialHashPepper: getEnv('SERIAL_HASH_PEPPER', 'dev-serial-pepper-change-in-prod'),
  evidenceSigningSecret: getEnv('EVIDENCE_SIGNING_SECRET', 'dev-evidence-signing-secret'),
  storageProvider: getEnv('STORAGE_PROVIDER', 'local')
};
