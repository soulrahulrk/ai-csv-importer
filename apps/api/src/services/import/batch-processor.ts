import type { CrmRecord, RawRecord, SkippedRecord } from '@csv-importer/shared';
import { env } from '../../config/env.js';
import { asyncPool } from '../../utils/async-pool.js';
import { logger } from '../../utils/logger.js';
import { withRetry } from '../../utils/retry.js';
import { AiProviderError, type AiProvider } from '../ai/types.js';

export interface BatchProgressUpdate {
  completedBatches: number;
  totalBatches: number;
  processedRows: number;
  importedCount: number;
  skippedCount: number;
  failedBatches: number;
  retryCount: number;
}

export interface BatchProcessingResult {
  records: CrmRecord[];
  skipped: SkippedRecord[];
  totalRetries: number;
  failedBatches: number;
}

/**
 * Chunks `rows` into fixed-size batches and runs them through the AI provider
 * with bounded concurrency, per-batch retry with backoff, and incremental
 * progress reporting. A batch that still fails after all retries does NOT
 * fail the whole import — its rows are recorded as skipped with the failure
 * reason, so one bad batch degrades gracefully (partial success) instead of
 * discarding everything already extracted.
 */
export async function runBatchExtraction(
  jobId: string,
  headers: string[],
  rows: RawRecord[],
  provider: AiProvider,
  onProgress: (update: BatchProgressUpdate) => void,
): Promise<BatchProcessingResult> {
  const batchSize = env.BATCH_SIZE;
  const concurrency = env.BATCH_CONCURRENCY;
  const maxRetries = env.MAX_RETRIES;

  const batches: RawRecord[][] = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }

  const records: CrmRecord[] = [];
  const skipped: SkippedRecord[] = [];
  let totalRetries = 0;
  let failedBatches = 0;
  let completedBatches = 0;

  await asyncPool(batches, concurrency, async (batchRows, batchIndex) => {
    const globalOffset = batchIndex * batchSize;

    try {
      const output = await withRetry(
        () => provider.extractBatch({ jobId, batchIndex, headers, rows: batchRows }),
        {
          maxRetries,
          shouldRetry: (error) => !(error instanceof AiProviderError) || error.retryable,
          onRetry: (attempt, error) => {
            totalRetries += 1;
            logger.warn(
              { jobId, batchIndex, attempt, err: (error as Error).message },
              'Retrying AI batch after transient failure',
            );
          },
        },
      );

      for (const rec of output.response.records) {
        const rowNumber = globalOffset + rec.sourceIndex + 1;
        const { sourceIndex: _sourceIndex, ...rest } = rec;
        records.push({ ...rest, rowNumber });
      }
      for (const sk of output.response.skipped) {
        const rowNumber = globalOffset + sk.sourceIndex + 1;
        skipped.push({ rowNumber, raw: batchRows[sk.sourceIndex] ?? {}, reason: sk.reason });
      }

      logger.info(
        { jobId, batchIndex, latencyMs: Math.round(output.latencyMs), model: output.model },
        'AI batch extracted',
      );
    } catch (error) {
      failedBatches += 1;
      logger.error(
        { jobId, batchIndex, err: (error as Error).message },
        'AI batch failed after exhausting retries; marking its rows as skipped',
      );
      batchRows.forEach((raw, i) => {
        skipped.push({
          rowNumber: globalOffset + i + 1,
          raw,
          reason: `AI extraction failed after ${maxRetries} retries: ${(error as Error).message}`,
        });
      });
    } finally {
      completedBatches += 1;
      onProgress({
        completedBatches,
        totalBatches: batches.length,
        processedRows: Math.min(completedBatches * batchSize, rows.length),
        importedCount: records.length,
        skippedCount: skipped.length,
        failedBatches,
        retryCount: totalRetries,
      });
    }
  });

  records.sort((a, b) => a.rowNumber - b.rowNumber);
  skipped.sort((a, b) => a.rowNumber - b.rowNumber);

  return { records, skipped, totalRetries, failedBatches };
}
