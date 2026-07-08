import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import type { ImportResult } from '@csv-importer/shared';

const app = createApp();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForCompletion(jobId: string, timeoutMs = 10_000): Promise<ImportResult> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await request(app).get(`/api/v1/imports/${jobId}`);
    if (res.body.status === 'completed' || res.body.status === 'failed') {
      return res.body as ImportResult;
    }
    await sleep(100);
  }
  throw new Error('Timed out waiting for import job to complete');
}

describe('GET /api/v1/health', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('POST /api/v1/imports', () => {
  it('rejects a request with no file', async () => {
    const res = await request(app).post('/api/v1/imports');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('FILE_REQUIRED');
  });

  it('rejects a non-CSV file', async () => {
    const res = await request(app)
      .post('/api/v1/imports')
      .attach('file', Buffer.from('not a csv'), { filename: 'notes.txt', contentType: 'application/pdf' });
    expect([400, 413]).toContain(res.status);
  });

  it('accepts a valid CSV, processes it end-to-end with the mock provider, and returns imported + skipped records', async () => {
    const csv = [
      'created_at,name,email,phone,status',
      '2026-05-13 14:20:48,John Doe,john.doe@example.com,9876543210,Interested follow up',
      '2026-05-13 14:25:30,No Contact,,,',
    ].join('\n');

    const uploadRes = await request(app)
      .post('/api/v1/imports')
      .attach('file', Buffer.from(csv), { filename: 'leads.csv', contentType: 'text/csv' });

    expect(uploadRes.status).toBe(202);
    expect(uploadRes.body.jobId).toBeTruthy();
    expect(uploadRes.body.totalRows).toBe(2);

    const result = await waitForCompletion(uploadRes.body.jobId);

    expect(result.status).toBe('completed');
    expect(result.importedCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.records[0]?.email).toBe('john.doe@example.com');
    expect(result.skipped[0]?.reason).toMatch(/email or mobile/i);
  });

  it('returns 404 for an unknown job id', async () => {
    const res = await request(app).get('/api/v1/imports/00000000-0000-0000-0000-000000000000');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed job id', async () => {
    const res = await request(app).get('/api/v1/imports/not-a-uuid');
    expect(res.status).toBe(400);
  });
});
