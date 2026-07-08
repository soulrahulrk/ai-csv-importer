'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ImportResult, ImportUploadResponse } from '@csv-importer/shared';
import { ApiClientError, getImportResult, getImportStreamUrl, uploadCsv } from '@/lib/api-client';

export type ImportStage = 'idle' | 'uploading' | 'processing' | 'completed' | 'failed';

export interface UseImportJobState {
  stage: ImportStage;
  upload: ImportUploadResponse | null;
  progress: ImportResult | null;
  errorMessage: string | null;
  startImport: (file: File) => Promise<void>;
  reset: () => void;
}

const MAX_CONSECUTIVE_STREAM_ERRORS = 3;

export function useImportJob(): UseImportJobState {
  const [stage, setStage] = useState<ImportStage>('idle');
  const [upload, setUpload] = useState<ImportUploadResponse | null>(null);
  const [progress, setProgress] = useState<ImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const errorCountRef = useRef(0);
  const subscribeRef = useRef<(jobId: string) => void>(() => {});

  const closeStream = useCallback(() => {
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
  }, []);

  useEffect(() => closeStream, [closeStream]);

  const reset = useCallback(() => {
    closeStream();
    errorCountRef.current = 0;
    setStage('idle');
    setUpload(null);
    setProgress(null);
    setErrorMessage(null);
  }, [closeStream]);

  const handleTerminalState = useCallback(
    (data: ImportResult) => {
      setProgress(data);
      if (data.status === 'completed') {
        setStage('completed');
        closeStream();
      } else if (data.status === 'failed') {
        setErrorMessage(data.error ?? 'The import failed while extracting records.');
        setStage('failed');
        closeStream();
      }
    },
    [closeStream],
  );

  const subscribeToProgress = useCallback(
    (jobId: string) => {
      const source = new EventSource(getImportStreamUrl(jobId));
      eventSourceRef.current = source;

      source.addEventListener('update', (event) => {
        errorCountRef.current = 0;
        const data = JSON.parse((event as MessageEvent).data) as ImportResult;
        if (data.status === 'completed' || data.status === 'failed') {
          handleTerminalState(data);
        } else {
          setProgress(data);
        }
      });

      source.onerror = () => {
        errorCountRef.current += 1;
        if (errorCountRef.current < MAX_CONSECUTIVE_STREAM_ERRORS) return;

        // The live stream is misbehaving (e.g. proxy dropped the connection).
        // Fall back to a one-shot REST check before giving up, instead of
        // retrying an SSE connection indefinitely.
        closeStream();
        getImportResult(jobId)
          .then((result) => {
            if (result.status === 'completed' || result.status === 'failed') {
              handleTerminalState(result);
            } else {
              setProgress(result);
              // Still in progress server-side but we lost the live feed — poll once more shortly.
              setTimeout(() => subscribeRef.current(jobId), 2000);
            }
          })
          .catch((error) => {
            setErrorMessage(error instanceof ApiClientError ? error.message : 'Lost connection to the server.');
            setStage('failed');
          });
      };
    },
    [closeStream, handleTerminalState],
  );

  useEffect(() => {
    subscribeRef.current = subscribeToProgress;
  }, [subscribeToProgress]);

  const startImport = useCallback(
    async (file: File) => {
      reset();
      setStage('uploading');
      try {
        const uploadRes = await uploadCsv(file);
        setUpload(uploadRes);
        setStage('processing');
        subscribeToProgress(uploadRes.jobId);
      } catch (error) {
        setStage('failed');
        setErrorMessage(
          error instanceof ApiClientError ? error.message : 'Something went wrong while uploading the file.',
        );
      }
    },
    [reset, subscribeToProgress],
  );

  return { stage, upload, progress, errorMessage, startImport, reset };
}
