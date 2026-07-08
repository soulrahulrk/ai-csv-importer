'use client';

import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { FileSpreadsheet, RotateCcw } from 'lucide-react';
import type { RawRecord } from '@csv-importer/shared';
import { Button } from '@/components/ui/button';
import { formatBytes, formatNumber } from '@/lib/formatters';
import type { CsvPreview } from '@/lib/csv-preview';
import { VirtualizedDataTable } from './virtualized-data-table';

interface CsvPreviewCardProps {
  preview: CsvPreview;
  onChangeFile: () => void;
  disabled?: boolean;
}

export function CsvPreviewCard({ preview, onChangeFile, disabled }: CsvPreviewCardProps) {
  const columns = useMemo<ColumnDef<RawRecord, string>[]>(
    () =>
      preview.headers.map((header) => ({
        id: header,
        header,
        accessorFn: (row) => row[header] ?? '',
        cell: (info) => {
          const value = info.getValue();
          return value ? <span>{value}</span> : <span className="text-muted-foreground/50">—</span>;
        },
      })),
    [preview.headers],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <FileSpreadsheet className="size-5" />
          </div>
          <div>
            <p className="text-sm font-medium">{preview.fileName}</p>
            <p className="text-xs text-muted-foreground">
              {formatBytes(preview.fileSizeBytes)} &middot; {formatNumber(preview.totalRows)} rows &middot;{' '}
              {preview.headers.length} columns detected
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onChangeFile} disabled={disabled}>
          <RotateCcw className="size-3.5" />
          Change file
        </Button>
      </div>

      <VirtualizedDataTable columns={columns} data={preview.previewRows} className="max-h-105" />

      {preview.totalRows > preview.previewRows.length && (
        <p className="text-xs text-muted-foreground">
          Showing the first {formatNumber(preview.previewRows.length)} of {formatNumber(preview.totalRows)} rows. All{' '}
          {formatNumber(preview.totalRows)} rows will be sent for AI extraction once you confirm.
        </p>
      )}
    </div>
  );
}
