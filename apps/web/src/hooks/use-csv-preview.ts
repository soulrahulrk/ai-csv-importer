'use client';

import { useCallback, useState } from 'react';
import { MAX_UPLOAD_SIZE_BYTES } from '@csv-importer/shared';
import { formatBytes } from '@/lib/formatters';
import { parseCsvPreview, type CsvPreview } from '@/lib/csv-preview';

export type CsvPreviewStatus = 'idle' | 'parsing' | 'ready' | 'error';

export interface UseCsvPreviewState {
  status: CsvPreviewStatus;
  file: File | null;
  preview: CsvPreview | null;
  errorMessage: string | null;
  loadFile: (file: File) => Promise<void>;
  reset: () => void;
}

function validateFile(file: File): string | null {
  const looksLikeCsv = /\.(csv|txt)$/i.test(file.name);
  if (!looksLikeCsv) return 'Only .csv files are supported.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return `File is too large (${formatBytes(file.size)}). Maximum allowed size is ${formatBytes(MAX_UPLOAD_SIZE_BYTES)}.`;
  }
  return null;
}

export function useCsvPreview(): UseCsvPreviewState {
  const [status, setStatus] = useState<CsvPreviewStatus>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reset = useCallback(() => {
    setStatus('idle');
    setFile(null);
    setPreview(null);
    setErrorMessage(null);
  }, []);

  const loadFile = useCallback(async (nextFile: File) => {
    const validationError = validateFile(nextFile);
    if (validationError) {
      setStatus('error');
      setFile(nextFile);
      setPreview(null);
      setErrorMessage(validationError);
      return;
    }

    setStatus('parsing');
    setFile(nextFile);
    setErrorMessage(null);

    try {
      const result = await parseCsvPreview(nextFile);
      setPreview(result);
      setStatus('ready');
    } catch (error) {
      setPreview(null);
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Could not read this CSV file.');
    }
  }, []);

  return { status, file, preview, errorMessage, loadFile, reset };
}
