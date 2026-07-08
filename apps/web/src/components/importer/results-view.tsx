'use client';

import { Download, FileJson, RotateCcw } from 'lucide-react';
import type { ImportResult } from '@csv-importer/shared';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { exportRecordsAsCsv, exportRecordsAsJson } from '@/lib/export';
import { ResultsSummary } from './results-summary';
import { ResultsTable } from './results-table';
import { SkippedTable } from './skipped-table';

interface ResultsViewProps {
  result: ImportResult;
  onImportAnother: () => void;
}

export function ResultsView({ result, onImportAnother }: ResultsViewProps) {
  const baseName = result.fileName.replace(/\.csv$/i, '');

  return (
    <div className="space-y-5">
      <ResultsSummary result={result} />

      <Tabs defaultValue="imported">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="imported">Imported ({result.importedCount})</TabsTrigger>
            <TabsTrigger value="skipped">Skipped ({result.skippedCount})</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={result.records.length === 0}
              onClick={() => exportRecordsAsCsv(result.records, `${baseName}-crm.csv`)}
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={result.records.length === 0}
              onClick={() => exportRecordsAsJson(result.records, `${baseName}-crm.json`)}
            >
              <FileJson className="size-3.5" />
              Export JSON
            </Button>
            <Button size="sm" onClick={onImportAnother}>
              <RotateCcw className="size-3.5" />
              Import another file
            </Button>
          </div>
        </div>

        <TabsContent value="imported" className="mt-4">
          <ResultsTable records={result.records} />
        </TabsContent>
        <TabsContent value="skipped" className="mt-4">
          <SkippedTable skipped={result.skipped} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
