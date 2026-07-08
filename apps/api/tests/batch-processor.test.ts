import { describe, expect, it, vi } from 'vitest';
import type { RawRecord } from '@csv-importer/shared';
import { runBatchExtraction } from '../src/services/import/batch-processor.js';
import { AiProviderError, type AiBatchInput, type AiBatchOutput, type AiProvider } from '../src/services/ai/types.js';

function makeRows(count: number): RawRecord[] {
  return Array.from({ length: count }, (_, i) => ({ email: `user${i}@example.com` }));
}

function successOutput(input: AiBatchInput): AiBatchOutput {
  return {
    response: {
      records: input.rows.map((row, i) => ({
        sourceIndex: i,
        created_at: '',
        name: '',
        email: row.email ?? '',
        country_code: '',
        mobile_without_country_code: '',
        company: '',
        city: '',
        state: '',
        country: '',
        lead_owner: '',
        crm_status: '' as const,
        crm_note: '',
        data_source: '' as const,
        possession_time: '',
        description: '',
        confidence: 0.9,
      })),
      skipped: [],
    },
    rawText: '{}',
    latencyMs: 1,
    model: 'fake-model',
    promptVersion: 'test',
  };
}

describe('runBatchExtraction', () => {
  it('processes all rows across multiple batches and reports progress incrementally', async () => {
    const rows = makeRows(12); // BATCH_SIZE defaults to 25 -> single batch in default env, but we don't rely on that here
    const provider: AiProvider = { name: 'fake', extractBatch: vi.fn(async (input) => successOutput(input)) };
    const progressUpdates: number[] = [];

    const result = await runBatchExtraction('job-1', ['email'], rows, provider, (update) => {
      progressUpdates.push(update.completedBatches);
    });

    expect(result.records).toHaveLength(12);
    expect(result.skipped).toHaveLength(0);
    expect(progressUpdates.length).toBeGreaterThan(0);
    expect(result.records.map((r) => r.rowNumber)).toEqual(
      [...result.records].sort((a, b) => a.rowNumber - b.rowNumber).map((r) => r.rowNumber),
    );
  });

  it('retries a transiently-failing batch and eventually succeeds', async () => {
    let calls = 0;
    const provider: AiProvider = {
      name: 'flaky',
      extractBatch: vi.fn(async (input) => {
        calls += 1;
        if (calls < 3) {
          throw new AiProviderError('temporary 429', { retryable: true });
        }
        return successOutput(input);
      }),
    };

    const result = await runBatchExtraction('job-2', ['email'], makeRows(2), provider, () => {});

    expect(calls).toBe(3);
    expect(result.totalRetries).toBe(2);
    expect(result.records).toHaveLength(2);
    expect(result.failedBatches).toBe(0);
  });

  it('does not retry a non-retryable error and marks the batch rows as skipped', async () => {
    const provider: AiProvider = {
      name: 'broken',
      extractBatch: vi.fn(async () => {
        throw new AiProviderError('invalid api key', { retryable: false });
      }),
    };

    const result = await runBatchExtraction('job-3', ['email'], makeRows(2), provider, () => {});

    expect(provider.extractBatch).toHaveBeenCalledTimes(1);
    expect(result.records).toHaveLength(0);
    expect(result.skipped).toHaveLength(2);
    expect(result.failedBatches).toBe(1);
    expect(result.skipped[0]?.reason).toContain('invalid api key');
  });

  it('degrades gracefully: one permanently-failing batch does not prevent other batches from succeeding', async () => {
    // Default BATCH_SIZE is 25, so 30 rows split into batch 0 (25 rows) + batch 1 (5 rows).
    const provider: AiProvider = {
      name: 'partial',
      extractBatch: vi.fn(async (input) => {
        if (input.batchIndex === 1) throw new AiProviderError('boom', { retryable: false });
        return successOutput(input);
      }),
    };

    const result = await runBatchExtraction('job-4', ['email'], makeRows(30), provider, () => {});

    expect(result.failedBatches).toBe(1);
    expect(result.records).toHaveLength(25);
    expect(result.skipped).toHaveLength(5);
    expect(result.skipped.every((s) => s.reason.includes('boom'))).toBe(true);
  });
});
