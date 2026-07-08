import { describe, expect, it } from 'vitest';
import { CRM_FIELD_KEYS, CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from '@csv-importer/shared';
import { buildUserPrompt, SYSTEM_PROMPT } from '../src/services/ai/prompt.js';

describe('extraction prompt', () => {
  it('documents every CRM field key from the shared schema', () => {
    for (const key of CRM_FIELD_KEYS) {
      expect(SYSTEM_PROMPT).toContain(`"${key}"`);
    }
  });

  it('documents every allowed crm_status and data_source value', () => {
    for (const value of CRM_STATUS_VALUES) expect(SYSTEM_PROMPT).toContain(value);
    for (const value of DATA_SOURCE_VALUES) expect(SYSTEM_PROMPT).toContain(value);
  });

  it('instructs the model to output strict JSON only, with no markdown fences', () => {
    expect(SYSTEM_PROMPT).toMatch(/STRICT JSON ONLY/i);
    expect(SYSTEM_PROMPT).toMatch(/no markdown code fences/i);
  });

  it('instructs the model to skip rows without email or mobile', () => {
    expect(SYSTEM_PROMPT).toMatch(/neither.*email.*nor.*mobile/is);
  });

  it('buildUserPrompt tags each row with its 0-based sourceIndex and includes original headers', () => {
    const prompt = buildUserPrompt({
      jobId: 'job',
      batchIndex: 0,
      headers: ['Full Name', 'Email'],
      rows: [{ 'Full Name': 'A', Email: 'a@x.com' }, { 'Full Name': 'B', Email: 'b@x.com' }],
    });

    expect(prompt).toContain('"sourceIndex":0');
    expect(prompt).toContain('"sourceIndex":1');
    expect(prompt).toContain('Full Name');
  });
});
