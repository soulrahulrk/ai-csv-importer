import { Router } from 'express';
import { createImport, getImportStatus, streamImportProgress } from '../controllers/import.controller.js';
import { importRateLimiter } from '../middlewares/rate-limit.middleware.js';
import { csvUpload } from '../middlewares/upload.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

export const importRouter = Router();

importRouter.post('/imports', importRateLimiter, csvUpload.single('file'), asyncHandler(createImport));
importRouter.get('/imports/:jobId', getImportStatus);
importRouter.get('/imports/:jobId/stream', streamImportProgress);
