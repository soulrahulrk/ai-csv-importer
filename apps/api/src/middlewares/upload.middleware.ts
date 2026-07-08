import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const ACCEPTED_EXTENSIONS = /\.(csv|txt)$/i;
const ACCEPTED_MIME_TYPES = new Set([
  'text/csv',
  'application/vnd.ms-excel',
  'application/csv',
  'text/plain',
  'application/octet-stream', // some browsers/OSes send this for .csv
]);

export const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extensionOk = ACCEPTED_EXTENSIONS.test(file.originalname);
    const mimeOk = ACCEPTED_MIME_TYPES.has(file.mimetype);
    if (!extensionOk && !mimeOk) {
      callback(AppError.badRequest('Only .csv files are accepted.', 'INVALID_FILE_TYPE'));
      return;
    }
    callback(null, true);
  },
});
