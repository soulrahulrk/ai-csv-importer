import { CheckCircle2, Clock, Cpu, RotateCw, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ImportResult } from '@csv-importer/shared';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatDuration, formatNumber } from '@/lib/formatters';

interface ResultsSummaryProps {
  result: ImportResult;
}

interface Stat {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
}

export function ResultsSummary({ result }: ResultsSummaryProps) {
  const stats: Stat[] = [
    {
      label: 'Imported',
      value: formatNumber(result.importedCount),
      icon: CheckCircle2,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Skipped',
      value: formatNumber(result.skippedCount),
      icon: XCircle,
      tone: 'text-amber-600 dark:text-amber-400',
    },
    { label: 'Processing time', value: formatDuration(result.durationMs), icon: Clock, tone: 'text-foreground' },
    { label: 'AI provider', value: result.aiProvider, icon: Cpu, tone: 'text-foreground' },
  ];

  if (result.retryCount > 0) {
    stats.push({
      label: 'Batch retries',
      value: formatNumber(result.retryCount),
      icon: RotateCw,
      tone: 'text-sky-600 dark:text-sky-400',
    });
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="flex items-center gap-3 px-4 py-3.5">
            <stat.icon className={cn('size-5 shrink-0', stat.tone)} />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold leading-tight capitalize">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
