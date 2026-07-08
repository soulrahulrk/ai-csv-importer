'use client';

import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import type { SkippedRecord } from '@csv-importer/shared';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { VirtualizedDataTable } from './virtualized-data-table';

interface SkippedTableProps {
  skipped: SkippedRecord[];
}

export function SkippedTable({ skipped }: SkippedTableProps) {
  const columns = useMemo<ColumnDef<SkippedRecord, string>[]>(
    () => [
      { id: 'rowNumber', header: '#', accessorFn: (r) => String(r.rowNumber), cell: (i) => i.getValue() },
      {
        id: 'reason',
        header: 'Reason skipped',
        accessorFn: (r) => r.reason,
        cell: (i) => <span className="text-amber-700 dark:text-amber-400">{i.getValue()}</span>,
      },
      {
        id: 'raw',
        header: 'Original row',
        accessorFn: (r) => JSON.stringify(r.raw),
        cell: (i) => {
          const raw = JSON.parse(i.getValue()) as Record<string, string>;
          const preview = Object.entries(raw)
            .filter(([, value]) => value)
            .map(([key, value]) => `${key}: ${value}`)
            .join(' · ');
          return (
            <Tooltip>
              <TooltipTrigger render={<span className="block max-w-md truncate text-left text-muted-foreground" />}>
                {preview || '(all fields blank)'}
              </TooltipTrigger>
              <TooltipContent className="max-w-sm whitespace-pre-wrap">
                {JSON.stringify(raw, null, 2)}
              </TooltipContent>
            </Tooltip>
          );
        },
      },
    ],
    [],
  );

  return (
    <VirtualizedDataTable columns={columns} data={skipped} className="max-h-130" emptyMessage="No rows were skipped." />
  );
}
