import { Readable } from 'node:stream';
import { parse } from 'fast-csv';
import type { RawRecord } from '@csv-importer/shared';
import { MAX_ROWS_PER_IMPORT } from '@csv-importer/shared';
import { AppError } from '../../utils/errors.js';
import { normalizeHeaders } from './csv-normalizer.js';

export interface ParsedCsv {
  headers: string[];
  rows: RawRecord[];
}

/**
 * Streams a CSV buffer into normalized records. Never assumes fixed column
 * names — headers are discovered from row 1 and deduplicated/blank-filled by
 * `normalizeHeaders`. Rejects with an `AppError` on malformed CSV, a blank
 * file, or a row count over `MAX_ROWS_PER_IMPORT`.
 */
export function parseCsvBuffer(buffer: Buffer): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    const rows: RawRecord[] = [];
    let headers: string[] = [];
    let settled = false;

    const fail = (error: AppError) => {
      if (settled) return;
      settled = true;
      stream.destroy();
      reject(error);
    };

    const stream = parse<Record<string, string>, Record<string, string>>({
      headers: (rawHeaders) => normalizeHeaders(rawHeaders),
      renameHeaders: false,
      ignoreEmpty: true,
      trim: true,
      discardUnmappedColumns: false,
    })
      .on('headers', (discovered: string[]) => {
        headers = discovered;
      })
      .on('data', (row: Record<string, string>) => {
        if (rows.length >= MAX_ROWS_PER_IMPORT) {
          fail(
            AppError.badRequest(
              `CSV exceeds the maximum supported ${MAX_ROWS_PER_IMPORT.toLocaleString()} rows.`,
              'ROW_LIMIT_EXCEEDED',
            ),
          );
          return;
        }
        // fast-csv leaves absent trailing columns as undefined; coerce to ''
        // so every row is a clean Record<string, string> for the AI layer.
        const normalizedRow: RawRecord = {};
        for (const key of headers) {
          normalizedRow[key] = row[key] ?? '';
        }
        rows.push(normalizedRow);
      })
      .on('error', (error: Error) => {
        fail(AppError.badRequest(`Could not parse CSV: ${error.message}`, 'CSV_PARSE_ERROR'));
      })
      .on('end', () => {
        if (settled) return;
        settled = true;
        if (headers.length === 0 || rows.length === 0) {
          reject(AppError.badRequest('The uploaded CSV is empty or has no data rows.', 'EMPTY_CSV'));
          return;
        }
        resolve({ headers, rows });
      });

    Readable.from(buffer).pipe(stream);
  });
}
