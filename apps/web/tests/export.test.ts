import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CrmRecord } from '@csv-importer/shared';
import { CRM_FIELD_KEYS } from '@csv-importer/shared';
import { exportRecordsAsCsv, exportRecordsAsJson } from '@/lib/export';

const sampleRecord: CrmRecord = {
  rowNumber: 1,
  created_at: '2026-05-13 14:20:48',
  name: 'John Doe',
  email: 'john@example.com',
  country_code: '+91',
  mobile_without_country_code: '9876543210',
  company: 'GrowEasy',
  city: 'Mumbai',
  state: 'Maharashtra',
  country: 'India',
  lead_owner: '',
  crm_status: 'GOOD_LEAD_FOLLOW_UP',
  crm_note: 'Note with, a comma',
  data_source: '',
  possession_time: '',
  description: '',
  confidence: 0.9,
};

describe('export utilities', () => {
  let capturedBlob: Blob | null = null;
  let clickedFileName = '';

  beforeEach(() => {
    capturedBlob = null;
    clickedFileName = '';

    URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return 'blob:mock-url';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = originalCreateElement(tag);
      if (tag === 'a') {
        vi.spyOn(el as HTMLAnchorElement, 'click').mockImplementation(() => {
          clickedFileName = (el as HTMLAnchorElement).download;
        });
      }
      return el;
    });
  });

  it('exportRecordsAsJson downloads a JSON blob with the given filename', async () => {
    exportRecordsAsJson([sampleRecord], 'leads.json');

    expect(clickedFileName).toBe('leads.json');
    expect(capturedBlob?.type).toBe('application/json');
    const text = await capturedBlob?.text();
    expect(JSON.parse(text ?? '')).toEqual([sampleRecord]);
  });

  it('exportRecordsAsCsv downloads a CSV blob with a header row matching the CRM schema', async () => {
    exportRecordsAsCsv([sampleRecord], 'leads.csv');

    expect(clickedFileName).toBe('leads.csv');
    expect(capturedBlob?.type).toBe('text/csv');
    const text = await capturedBlob?.text();
    const [header, row] = (text ?? '').split('\n');
    expect(header).toBe(CRM_FIELD_KEYS.join(','));
    expect(row).toContain('"Note with, a comma"');
  });
});
