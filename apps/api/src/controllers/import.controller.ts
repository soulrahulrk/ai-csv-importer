import type { Request, Response } from 'express';
import { AppError } from '../utils/errors.js';
import { openSseChannel } from '../utils/sse.js';
import { jobParamsSchema } from '../validation/import.validation.js';
import { getImportJob, startImportJob } from '../services/import/import-job.service.js';

export async function createImport(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw AppError.badRequest('No file uploaded. Attach a CSV under the "file" field.', 'FILE_REQUIRED');
  }

  const result = await startImportJob(req.file.originalname, req.file.buffer);
  res.status(202).json(result);
}

export function getImportStatus(req: Request, res: Response): void {
  const { jobId } = jobParamsSchema.parse(req.params);
  const job = getImportJob(jobId);
  res.status(200).json(job.result);
}

export function streamImportProgress(req: Request, res: Response): void {
  const { jobId } = jobParamsSchema.parse(req.params);
  const job = getImportJob(jobId);

  const { send, close } = openSseChannel(res);
  send('update', job.result);

  if (job.result.status === 'completed' || job.result.status === 'failed') {
    close();
    return;
  }

  const onUpdate = (result: typeof job.result): void => {
    send('update', result);
    if (result.status === 'completed' || result.status === 'failed') {
      close();
    }
  };

  job.emitter.on('update', onUpdate);
  req.on('close', () => job.emitter.off('update', onUpdate));
}
