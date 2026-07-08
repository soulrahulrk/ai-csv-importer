'use client';

import { Loader2 } from 'lucide-react';
import type { ImportResult } from '@csv-importer/shared';
import { Progress } from '@/components/ui/progress';
import { formatNumber } from '@/lib/formatters';

interface ImportProgressCardProps {
  progress: ImportResult | null;
  fileName: string;
}

export function ImportProgressCard({ progress, fileName }: ImportProgressCardProps) {
  const percentage = progress?.percentage ?? 0;

  return (
    <div className="space-y-6 rounded-2xl border bg-card p-8 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold">Extracting leads from {fileName}</p>
        <p className="text-sm text-muted-foreground">{progress?.message ?? 'Starting up…'}</p>
      </div>

      <div className="mx-auto max-w-md space-y-2">
        <Progress value={percentage} />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{percentage}%</span>
          <span>
            {formatNumber(progress?.completedBatches ?? 0)} / {formatNumber(progress?.totalBatches ?? 0)} batches
          </span>
        </div>
      </div>

      <div className="mx-auto grid max-w-md grid-cols-3 gap-3 text-sm">
        <ProgressStat label="Imported" value={progress?.importedCount ?? 0} />
        <ProgressStat label="Skipped" value={progress?.skippedCount ?? 0} />
        <ProgressStat label="Retries" value={progress?.retryCount ?? 0} />
      </div>
    </div>
  );
}

function ProgressStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-muted/50 px-3 py-2">
      <p className="text-lg font-semibold tabular-nums">{formatNumber(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
