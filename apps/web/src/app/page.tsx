'use client';

import { useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { SiteHeader } from '@/components/layout/site-header';
import { UploadDropzone } from '@/components/importer/upload-dropzone';
import { CsvPreviewCard } from '@/components/importer/csv-preview-card';
import { ConfirmBar } from '@/components/importer/confirm-bar';
import { ImportProgressCard } from '@/components/importer/import-progress-card';
import { ResultsView } from '@/components/importer/results-view';
import { ErrorState } from '@/components/importer/error-state';
import { useCsvPreview } from '@/hooks/use-csv-preview';
import { useImportJob } from '@/hooks/use-import-job';

export default function ImporterPage() {
  const csv = useCsvPreview();
  const job = useImportJob();

  const handleFileSelected = useCallback(
    (file: File) => {
      job.reset();
      void csv.loadFile(file);
    },
    [csv, job],
  );

  const handleConfirm = useCallback(() => {
    if (!csv.file) return;
    void job.startImport(csv.file);
  }, [csv.file, job]);

  const handleStartOver = useCallback(() => {
    job.reset();
    csv.reset();
  }, [csv, job]);

  const handleRetry = useCallback(() => {
    job.reset();
  }, [job]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Import your leads</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Upload a CSV from any source — Facebook, Google Ads, a CRM export, or a manual sheet. AI maps whatever
            columns it finds into the GrowEasy CRM format automatically.
          </p>
        </div>

        {job.stage === 'completed' && job.progress ? (
          <ResultsView result={job.progress} onImportAnother={handleStartOver} />
        ) : job.stage === 'failed' ? (
          <ErrorState message={job.errorMessage ?? 'The import could not be completed.'} onRetry={handleRetry} />
        ) : job.stage === 'uploading' || job.stage === 'processing' ? (
          <ImportProgressCard progress={job.progress} fileName={csv.file?.name ?? 'your file'} />
        ) : csv.status === 'ready' && csv.preview ? (
          <div className="space-y-5">
            <CsvPreviewCard preview={csv.preview} onChangeFile={csv.reset} />
            <ConfirmBar
              totalRows={csv.preview.totalRows}
              columnCount={csv.preview.headers.length}
              isSubmitting={false}
              onConfirm={handleConfirm}
            />
          </div>
        ) : csv.status === 'parsing' ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-16 text-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
            <p className="text-sm">Reading {csv.file?.name}…</p>
          </div>
        ) : (
          <div className="space-y-3">
            <UploadDropzone onFileSelected={handleFileSelected} />
            {csv.status === 'error' && csv.errorMessage && (
              <p className="text-sm text-destructive" role="alert">
                {csv.errorMessage}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
