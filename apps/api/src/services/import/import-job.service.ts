import { EventEmitter } from 'node:events';
import type { ImportResult, RawRecord } from '@csv-importer/shared';
import { AppError } from '../../utils/errors.js';
import { generateId } from '../../utils/id.js';
import { logger } from '../../utils/logger.js';
import type { AiProvider } from '../ai/types.js';
import { getAiProvider } from '../ai/provider.factory.js';
import { parseCsvBuffer } from '../csv/csv-parser.service.js';
import { runBatchExtraction } from './batch-processor.js';
import { createJob, getJob, type ImportJob } from './import-job.store.js';
import { env } from '../../config/env.js';

export interface StartImportResult {
  jobId: string;
  fileName: string;
  totalRows: number;
  totalBatches: number;
  headers: string[];
  status: ImportResult['status'];
}

export async function startImportJob(fileName: string, buffer: Buffer): Promise<StartImportResult> {
  const { headers, rows } = await parseCsvBuffer(buffer);

  const jobId = generateId();
  const totalBatches = Math.ceil(rows.length / env.BATCH_SIZE);
  const now = new Date().toISOString();
  const provider = getAiProvider();

  const job: ImportJob = {
    id: jobId,
    fileName,
    aiProvider: provider.name,
    emitter: new EventEmitter(),
    result: {
      jobId,
      status: 'queued',
      totalRows: rows.length,
      totalBatches,
      completedBatches: 0,
      processedRows: 0,
      importedCount: 0,
      skippedCount: 0,
      failedBatches: 0,
      retryCount: 0,
      percentage: 0,
      message: 'Queued for AI extraction',
      updatedAt: now,
      fileName,
      aiProvider: provider.name,
      startedAt: now,
      completedAt: null,
      durationMs: null,
      records: [],
      skipped: [],
      error: null,
    },
  };

  createJob(job);
  job.emitter.setMaxListeners(20);

  void processImportJob(job, headers, rows, provider).catch((error: unknown) => {
    logger.error({ jobId, err: (error as Error).message }, 'Import job crashed unexpectedly');
    patchJob(job, {
      status: 'failed',
      message: 'Import failed unexpectedly',
      error: (error as Error).message,
      completedAt: new Date().toISOString(),
    });
  });

  return { jobId, fileName, totalRows: rows.length, totalBatches, headers, status: job.result.status };
}

function patchJob(job: ImportJob, patch: Partial<ImportResult>): void {
  job.result = { ...job.result, ...patch, updatedAt: new Date().toISOString() };
  job.emitter.emit('update', job.result);
}

async function processImportJob(
  job: ImportJob,
  headers: string[],
  rows: RawRecord[],
  provider: AiProvider,
): Promise<void> {
  const startedAt = Date.now();
  patchJob(job, {
    status: 'extracting',
    message: `Extracting ${rows.length} row(s) with ${provider.name}...`,
  });

  const { records, skipped, totalRetries, failedBatches } = await runBatchExtraction(
    job.id,
    headers,
    rows,
    provider,
    (update) => {
      const percentage =
        job.result.totalBatches === 0 ? 100 : Math.round((update.completedBatches / job.result.totalBatches) * 100);
      patchJob(job, {
        completedBatches: update.completedBatches,
        processedRows: update.processedRows,
        importedCount: update.importedCount,
        skippedCount: update.skippedCount,
        failedBatches: update.failedBatches,
        retryCount: update.retryCount,
        percentage,
        message: `Processed ${update.completedBatches}/${job.result.totalBatches} batch(es)...`,
      });
    },
  );

  const durationMs = Date.now() - startedAt;
  patchJob(job, {
    status: 'completed',
    records,
    skipped,
    importedCount: records.length,
    skippedCount: skipped.length,
    failedBatches,
    retryCount: totalRetries,
    percentage: 100,
    message: `Completed: ${records.length} imported, ${skipped.length} skipped`,
    completedAt: new Date().toISOString(),
    durationMs,
  });

  logger.info(
    {
      jobId: job.id,
      provider: provider.name,
      imported: records.length,
      skipped: skipped.length,
      durationMs,
      retries: totalRetries,
      failedBatches,
    },
    'Import job completed',
  );
}

export function getImportJob(jobId: string): ImportJob {
  const job = getJob(jobId);
  if (!job) {
    throw AppError.notFound(`Import job "${jobId}" was not found (it may have expired).`, 'JOB_NOT_FOUND');
  }
  return job;
}
