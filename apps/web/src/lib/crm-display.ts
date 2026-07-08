import { CRM_STATUS_LABELS, type CrmStatus } from '@csv-importer/shared';

export const STATUS_BADGE_STYLES: Record<CrmStatus | '', string> = {
  GOOD_LEAD_FOLLOW_UP: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
  SALE_DONE: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20',
  DID_NOT_CONNECT: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20',
  BAD_LEAD: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20',
  '': 'bg-muted text-muted-foreground border-transparent',
};

export function statusLabel(status: CrmStatus | ''): string {
  return status ? CRM_STATUS_LABELS[status] : 'Unclassified';
}

export interface ConfidenceTone {
  label: string;
  dotClassName: string;
  textClassName: string;
}

export function confidenceTone(confidence: number): ConfidenceTone {
  if (confidence >= 0.8) {
    return { label: 'High', dotClassName: 'bg-emerald-500', textClassName: 'text-emerald-700 dark:text-emerald-400' };
  }
  if (confidence >= 0.5) {
    return { label: 'Medium', dotClassName: 'bg-amber-500', textClassName: 'text-amber-700 dark:text-amber-400' };
  }
  return { label: 'Low', dotClassName: 'bg-rose-500', textClassName: 'text-rose-700 dark:text-rose-400' };
}
