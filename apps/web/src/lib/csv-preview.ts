import Papa from 'papaparse';
import { normalizeHeaders, type RawRecord } from '@csv-importer/shared';

export interface CsvPreview {
  headers: string[];
  previewRows: RawRecord[];
  totalRows: number;
  fileName: string;
  fileSizeBytes: number;
}

const DEFAULT_PREVIEW_ROW_LIMIT = 100;

/**
 * Parses a CSV file entirely client-side for the upload preview (Step 1-2 of
 * the assignment flow — no AI, no backend call). Uses PapaParse's `step`
 * callback instead of loading the whole file into memory: only the first
 * `previewRowLimit` rows are materialized, while the rest are still streamed
 * through to get an accurate total row count. This keeps very large CSVs
 * (100k+ rows) from freezing the tab just to show a preview.
 */
export function parseCsvPreview(
  file: File,
  previewRowLimit: number = DEFAULT_PREVIEW_ROW_LIMIT,
): Promise<CsvPreview> {
  return new Promise((resolve, reject) => {
    let headers: string[] = [];
    const previewRows: RawRecord[] = [];
    let totalRows = 0;
    let settled = false;

    Papa.parse<string[]>(file, {
      header: false,
      skipEmptyLines: 'greedy',
      worker: true,
      step: (result) => {
        if (settled) return;
        const row = result.data;

        if (headers.length === 0) {
          headers = normalizeHeaders(row);
          return;
        }

        totalRows += 1;
        if (previewRows.length < previewRowLimit) {
          const record: RawRecord = {};
          headers.forEach((header, index) => {
            record[header] = row[index] ?? '';
          });
          previewRows.push(record);
        }
      },
      complete: () => {
        if (settled) return;
        settled = true;
        if (headers.length === 0 || totalRows === 0) {
          reject(new Error('The uploaded CSV is empty or has no data rows.'));
          return;
        }
        resolve({ headers, previewRows, totalRows, fileName: file.name, fileSizeBytes: file.size });
      },
      error: (error) => {
        if (settled) return;
        settled = true;
        reject(new Error(`Could not parse CSV: ${error.message}`));
      },
    });
  });
}
