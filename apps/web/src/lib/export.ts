import { CRM_FIELD_KEYS, type CrmRecord } from '@csv-importer/shared';

function downloadBlob(content: BlobPart, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportRecordsAsJson(records: CrmRecord[], fileName: string): void {
  downloadBlob(JSON.stringify(records, null, 2), 'application/json', fileName);
}

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function exportRecordsAsCsv(records: CrmRecord[], fileName: string): void {
  const header = CRM_FIELD_KEYS.join(',');
  const lines = records.map((record) => CRM_FIELD_KEYS.map((key) => csvEscape(record[key as keyof CrmRecord])).join(','));
  downloadBlob([header, ...lines].join('\n'), 'text/csv', fileName);
}
