'use client';

import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import type { CrmRecord } from '@csv-importer/shared';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { confidenceTone, statusLabel, STATUS_BADGE_STYLES } from '@/lib/crm-display';
import { formatDateTime } from '@/lib/formatters';
import { VirtualizedDataTable } from './virtualized-data-table';

function Cell({ value }: { value: string }) {
  return value ? <span>{value}</span> : <span className="text-muted-foreground/40">—</span>;
}

function TruncatedCell({ value, maxWidth = 220 }: { value: string; maxWidth?: number }) {
  if (!value) return <span className="text-muted-foreground/40">—</span>;
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="block truncate text-left" style={{ maxWidth }} />}>
        {value}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs whitespace-pre-wrap">{value}</TooltipContent>
    </Tooltip>
  );
}

interface ResultsTableProps {
  records: CrmRecord[];
}

export function ResultsTable({ records }: ResultsTableProps) {
  const columns = useMemo<ColumnDef<CrmRecord, string>[]>(
    () => [
      { id: 'rowNumber', header: '#', accessorFn: (r) => String(r.rowNumber), cell: (i) => i.getValue() },
      { id: 'name', header: 'Name', accessorFn: (r) => r.name, cell: (i) => <Cell value={i.getValue()} /> },
      { id: 'email', header: 'Email', accessorFn: (r) => r.email, cell: (i) => <Cell value={i.getValue()} /> },
      {
        id: 'phone',
        header: 'Phone',
        accessorFn: (r) => (r.mobile_without_country_code ? `${r.country_code} ${r.mobile_without_country_code}` : ''),
        cell: (i) => <Cell value={i.getValue()} />,
      },
      { id: 'company', header: 'Company', accessorFn: (r) => r.company, cell: (i) => <Cell value={i.getValue()} /> },
      {
        id: 'location',
        header: 'Location',
        accessorFn: (r) => [r.city, r.state, r.country].filter(Boolean).join(', '),
        cell: (i) => <TruncatedCell value={i.getValue()} />,
      },
      {
        id: 'crm_status',
        header: 'Status',
        accessorFn: (r) => r.crm_status,
        cell: (i) => {
          const status = i.getValue() as CrmRecord['crm_status'];
          return (
            <Badge variant="outline" className={STATUS_BADGE_STYLES[status]}>
              {statusLabel(status)}
            </Badge>
          );
        },
      },
      {
        id: 'data_source',
        header: 'Source',
        accessorFn: (r) => r.data_source,
        cell: (i) => <Cell value={i.getValue()} />,
      },
      { id: 'lead_owner', header: 'Owner', accessorFn: (r) => r.lead_owner, cell: (i) => <Cell value={i.getValue()} /> },
      {
        id: 'possession_time',
        header: 'Possession',
        accessorFn: (r) => r.possession_time,
        cell: (i) => <Cell value={i.getValue()} />,
      },
      {
        id: 'crm_note',
        header: 'Note',
        accessorFn: (r) => r.crm_note,
        cell: (i) => <TruncatedCell value={i.getValue()} maxWidth={260} />,
      },
      {
        id: 'created_at',
        header: 'Created',
        accessorFn: (r) => r.created_at,
        cell: (i) => <Cell value={i.getValue() ? formatDateTime(i.getValue()) : ''} />,
      },
      {
        id: 'confidence',
        header: 'Confidence',
        accessorFn: (r) => String(r.confidence),
        cell: (i) => {
          const value = Number(i.getValue());
          const tone = confidenceTone(value);
          return (
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${tone.textClassName}`}>
              <span className={`size-1.5 rounded-full ${tone.dotClassName}`} />
              {tone.label} &middot; {Math.round(value * 100)}%
            </span>
          );
        },
      },
    ],
    [],
  );

  return (
    <VirtualizedDataTable
      columns={columns}
      data={records}
      className="max-h-130"
      emptyMessage="No records were imported."
    />
  );
}
