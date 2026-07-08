import { describe, expect, it } from 'vitest';
import { MockAiProvider } from '../src/services/ai/providers/mock.provider.js';

const provider = new MockAiProvider();

describe('MockAiProvider (heuristic extractor)', () => {
  it('extracts a clean CRM-style row with all fields present', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['name', 'email', 'phone', 'status'],
      rows: [{ name: 'John Doe', email: 'john@example.com', phone: '9876543210', status: 'Interested, follow up' }],
    });

    expect(output.response.skipped).toHaveLength(0);
    const [record] = output.response.records;
    expect(record?.name).toBe('John Doe');
    expect(record?.email).toBe('john@example.com');
    expect(record?.mobile_without_country_code).toBe('9876543210');
    expect(record?.country_code).toBe('+91');
    expect(record?.crm_status).toBe('GOOD_LEAD_FOLLOW_UP');
  });

  it('skips a row with neither email nor mobile number', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['name', 'note'],
      rows: [{ name: 'Ramesh', note: 'Follow up next week' }],
    });

    expect(output.response.records).toHaveLength(0);
    expect(output.response.skipped).toEqual([{ sourceIndex: 0, reason: 'No email or mobile number present' }]);
  });

  it('uses the first email/phone and appends the rest to crm_note', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['name', 'contact_info'],
      rows: [
        {
          name: 'Priya',
          contact_info: 'priya@x.com, priya.alt@y.com, 9876543210, 9123456780',
        },
      ],
    });

    const [record] = output.response.records;
    expect(record?.email).toBe('priya@x.com');
    expect(record?.crm_note).toContain('priya.alt@y.com');
    expect(record?.crm_note).toContain('9123456780');
  });

  it('maps a status column value to the closest allowed enum via keyword heuristics', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['email', 'stage'],
      rows: [{ email: 'a@x.com', stage: 'Deal closed won' }],
    });

    expect(output.response.records[0]?.crm_status).toBe('SALE_DONE');
  });

  it('leaves crm_status blank when nothing indicates a status', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['email'],
      rows: [{ email: 'a@x.com' }],
    });

    expect(output.response.records[0]?.crm_status).toBe('');
  });

  it('fuzzy-maps a campaign/project column to an allowed data_source slug', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['email', 'campaign_name'],
      rows: [{ email: 'a@x.com', campaign_name: 'Sarjapur Plots - June' }],
    });

    expect(output.response.records[0]?.data_source).toBe('sarjapur_plots');
  });

  it('infers crm_status from free-text notes when there is no dedicated status column', async () => {
    const output = await provider.extractBatch({
      jobId: 'test',
      batchIndex: 0,
      headers: ['email', 'comments'],
      rows: [{ email: 'a@x.com', comments: 'Not interested, closed lost' }],
    });

    expect(output.response.records[0]?.crm_status).toBe('BAD_LEAD');
  });

  it('assigns every input row to exactly one of records/skipped, referencing sourceIndex', async () => {
    const rows: Array<Record<string, string>> = [
      { email: 'a@x.com' },
      { name: 'no contact' },
      { phone: '9876543210' },
    ];
    const output = await provider.extractBatch({ jobId: 'test', batchIndex: 2, headers: ['email', 'name', 'phone'], rows });

    const allIndices = [...output.response.records.map((r) => r.sourceIndex), ...output.response.skipped.map((s) => s.sourceIndex)].sort();
    expect(allIndices).toEqual([0, 1, 2]);
  });
});
