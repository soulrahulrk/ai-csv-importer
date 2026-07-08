const BOM = '﻿';

/**
 * Normalizes a raw CSV header row so downstream code never has to deal with
 * blank, whitespace-only, BOM-prefixed, or duplicate column names — all of
 * which show up constantly in real-world exports (Facebook/Google lead ads
 * routinely export duplicate "email" or unnamed trailing columns).
 *
 * Shared between the backend's streaming parser (fast-csv) and the
 * frontend's client-side preview parser (PapaParse) so a file previews
 * identically to how the server will actually parse it.
 */
export function normalizeHeaders(rawHeaders: Array<string | null | undefined>): string[] {
  const seen = new Map<string, number>();

  return rawHeaders.map((raw, index) => {
    let header = (raw ?? '').replace(BOM, '').trim();

    if (!header) {
      header = `column_${index + 1}`;
    }

    const priorCount = seen.get(header.toLowerCase());
    if (priorCount === undefined) {
      seen.set(header.toLowerCase(), 1);
      return header;
    }

    const nextCount = priorCount + 1;
    seen.set(header.toLowerCase(), nextCount);
    return `${header}_${nextCount}`;
  });
}
