'use client';

import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/formatters';

interface ConfirmBarProps {
  totalRows: number;
  columnCount: number;
  isSubmitting: boolean;
  onConfirm: () => void;
}

export function ConfirmBar({ totalRows, columnCount, isSubmitting, onConfirm }: ConfirmBarProps) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
      <p className="text-sm text-muted-foreground">
        Ready to extract <span className="font-medium text-foreground">{formatNumber(totalRows)} rows</span> across{' '}
        <span className="font-medium text-foreground">{columnCount} columns</span> into the GrowEasy CRM format. No
        data has been sent to the server yet.
      </p>
      <Button onClick={onConfirm} disabled={isSubmitting} size="lg" className="w-full shrink-0 sm:w-auto">
        {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {isSubmitting ? 'Starting extraction…' : 'Confirm & Extract with AI'}
      </Button>
    </div>
  );
}
