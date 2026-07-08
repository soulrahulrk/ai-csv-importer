import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MAX_UPLOAD_SIZE_BYTES } from '@csv-importer/shared';
import { useCsvPreview } from '@/hooks/use-csv-preview';

function makeFile(name: string, content: string, type = 'text/csv'): File {
  return new File([content], name, { type });
}

describe('useCsvPreview', () => {
  it('starts in the idle state', () => {
    const { result } = renderHook(() => useCsvPreview());
    expect(result.current.status).toBe('idle');
    expect(result.current.preview).toBeNull();
  });

  it('rejects a non-CSV file without attempting to parse it', async () => {
    const { result } = renderHook(() => useCsvPreview());

    await act(async () => {
      await result.current.loadFile(makeFile('leads.pdf', 'not a csv', 'application/pdf'));
    });

    expect(result.current.status).toBe('error');
    expect(result.current.errorMessage).toMatch(/only \.csv files/i);
  });

  it('rejects an empty file', async () => {
    const { result } = renderHook(() => useCsvPreview());

    await act(async () => {
      await result.current.loadFile(makeFile('leads.csv', ''));
    });

    expect(result.current.status).toBe('error');
    expect(result.current.errorMessage).toMatch(/empty/i);
  });

  it('rejects a file larger than the max upload size', async () => {
    const { result } = renderHook(() => useCsvPreview());
    const oversized = new File([new Uint8Array(MAX_UPLOAD_SIZE_BYTES + 1)], 'huge.csv', { type: 'text/csv' });

    await act(async () => {
      await result.current.loadFile(oversized);
    });

    expect(result.current.status).toBe('error');
    expect(result.current.errorMessage).toMatch(/too large/i);
  });

  it('reset returns the hook to idle', async () => {
    const { result } = renderHook(() => useCsvPreview());

    await act(async () => {
      await result.current.loadFile(makeFile('leads.pdf', 'x', 'application/pdf'));
    });
    expect(result.current.status).toBe('error');

    act(() => result.current.reset());

    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.file).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });
});
