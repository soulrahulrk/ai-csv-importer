'use client';

import { useCallback, useRef, useState } from 'react';
import { FileUp, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatBytes } from '@/lib/formatters';
import { MAX_UPLOAD_SIZE_BYTES } from '@csv-importer/shared';

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export function UploadDropzone({ onFileSelected, disabled }: UploadDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected],
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(event) => {
        if (!disabled && (event.key === 'Enter' || event.key === ' ')) inputRef.current?.click();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragActive(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setIsDragActive(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragActive(false);
        if (!disabled) handleFiles(event.dataTransfer.files);
      }}
      className={cn(
        'upload-zone group relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition-colors',
        'cursor-pointer select-none',
        isDragActive ? 'border-primary bg-accent' : 'border-border hover:border-primary/50 hover:bg-muted/40',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => handleFiles(event.target.files)}
      />
      <div
        className={cn(
          'flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground transition-transform',
          isDragActive && 'scale-110',
        )}
      >
        {isDragActive ? <FileUp className="size-7" /> : <UploadCloud className="size-7" />}
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold">
          {isDragActive ? 'Drop your CSV file here' : 'Drag & drop your CSV file here'}
        </p>
        <p className="text-sm text-muted-foreground">or browse files on your computer</p>
      </div>
      <p className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
        Supports .csv &middot; max {formatBytes(MAX_UPLOAD_SIZE_BYTES)} &middot; any column layout
      </p>
    </div>
  );
}
