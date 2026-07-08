import { describe, expect, it } from 'vitest';
import { parseCsvBuffer } from '../src/services/csv/csv-parser.service.js';
import { AppError } from '../src/utils/errors.js';

const toBuffer = (text: string): Buffer => Buffer.from(text, 'utf-8');

describe('parseCsvBuffer', () => {
  it('parses a well-formed CSV into headers + rows', async () => {
    const csv = 'name,email\nJohn Doe,john@example.com\nJane Roe,jane@example.com\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.headers).toEqual(['name', 'email']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual({ name: 'John Doe', email: 'john@example.com' });
  });

  it('deduplicates repeated header names', async () => {
    const csv = 'email,email,phone\na@x.com,b@x.com,123\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.headers).toEqual(['email', 'email_2', 'phone']);
    expect(result.rows[0]).toEqual({ email: 'a@x.com', email_2: 'b@x.com', phone: '123' });
  });

  it('fills in blank/whitespace-only headers with column_N', async () => {
    const csv = 'name,,  \nJohn,extra1,extra2\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.headers).toEqual(['name', 'column_2', 'column_3']);
  });

  it('strips a UTF-8 BOM from the first header', async () => {
    const csv = '﻿name,email\nJohn,john@example.com\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.headers[0]).toBe('name');
  });

  it('rejects a completely blank CSV', async () => {
    await expect(parseCsvBuffer(toBuffer(''))).rejects.toThrow(AppError);
  });

  it('rejects a CSV with headers but no data rows', async () => {
    await expect(parseCsvBuffer(toBuffer('name,email\n'))).rejects.toMatchObject({ code: 'EMPTY_CSV' });
  });

  it('handles rows with fewer columns than headers by defaulting to empty string', async () => {
    const csv = 'name,email,phone\nJohn,,\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.rows[0]).toEqual({ name: 'John', email: '', phone: '' });
  });

  it('handles quoted fields containing commas and embedded newlines', async () => {
    const csv = 'name,note\n"Doe, John","Line one\nLine two"\n';
    const result = await parseCsvBuffer(toBuffer(csv));

    expect(result.rows[0]?.name).toBe('Doe, John');
    expect(result.rows[0]?.note).toBe('Line one\nLine two');
  });

  it('rejects malformed CSV with an unterminated quoted field', async () => {
    const csv = 'name,note\n"Unterminated,note\n';
    await expect(parseCsvBuffer(toBuffer(csv))).rejects.toThrow(AppError);
  });
});
