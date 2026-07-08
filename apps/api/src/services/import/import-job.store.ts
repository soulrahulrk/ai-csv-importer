import { EventEmitter } from 'node:events';
import type { ImportResult } from '@csv-importer/shared';

export interface ImportJob {
  id: string;
  fileName: string;
  aiProvider: string;
  emitter: EventEmitter;
  result: ImportResult;
}

const jobs = new Map<string, ImportJob>();

/**
 * Jobs live in memory only (the assignment allows a stateless design). A TTL
 * keeps the process from leaking memory if a client never comes back to poll —
 * long enough for realistic upload -> extract -> view flows, short enough
 * that a long-running server doesn't accumulate stale jobs.
 */
const JOB_TTL_MS = 30 * 60 * 1000;

export function createJob(job: ImportJob): void {
  jobs.set(job.id, job);
  setTimeout(() => jobs.delete(job.id), JOB_TTL_MS).unref();
}

export function getJob(jobId: string): ImportJob | undefined {
  return jobs.get(jobId);
}
