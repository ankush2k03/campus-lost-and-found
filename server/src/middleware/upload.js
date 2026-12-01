import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EVIDENCE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const storage = multer.memoryStorage();

function createUploadMiddleware(fieldAllowedMimes) {
  return multer({
    storage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5 MB per file
      files: 9
    },
    fileFilter(req, file, cb) {
      const allowed = fieldAllowedMimes[file.fieldname];
      if (!allowed || !allowed.has(file.mimetype)) {
        return cb(
          new AppError(
            `Unsupported file type '${file.mimetype}' for field '${file.fieldname}'`,
            400
          )
        );
      }
      return cb(null, true);
    }
  });
}

export const uploadItemFiles = createUploadMiddleware({
  publicImages: IMAGE_MIMES,
  invoiceDocs: EVIDENCE_MIMES,
  ownershipPhotos: IMAGE_MIMES
}).fields([
  { name: 'publicImages', maxCount: 4 },
  { name: 'invoiceDocs', maxCount: 2 },
  { name: 'ownershipPhotos', maxCount: 3 }
]);

export const uploadPrivateEvidence = createUploadMiddleware({
  invoiceDocs: EVIDENCE_MIMES,
  proofImages: IMAGE_MIMES
}).fields([
  { name: 'invoiceDocs', maxCount: 2 },
  { name: 'proofImages', maxCount: 3 }
]);
