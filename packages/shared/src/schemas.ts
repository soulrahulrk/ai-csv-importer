import { z } from 'zod';
import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from './constants.js';

/** A single raw CSV row after parsing — header-keyed, string values only. */
export const rawRecordSchema = z.record(z.string(), z.string());
export type RawRecord = z.infer<typeof rawRecordSchema>;

const enumOrBlank = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]);

/**
 * Shape the AI model must return for a single extracted record, in STRICT JSON.
 * `sourceIndex` ties the output back to its position in the batch we sent —
 * the model never invents rows, it only annotates ones we gave it.
 */
export const aiExtractedRecordSchema = z.object({
  sourceIndex: z.number().int().nonnegative(),
  created_at: z.string().default(''),
  name: z.string().default(''),
  email: z.string().default(''),
  country_code: z.string().default(''),
  mobile_without_country_code: z.string().default(''),
  company: z.string().default(''),
  city: z.string().default(''),
  state: z.string().default(''),
  country: z.string().default(''),
  lead_owner: z.string().default(''),
  crm_status: enumOrBlank(CRM_STATUS_VALUES).catch(''),
  crm_note: z.string().default(''),
  data_source: enumOrBlank(DATA_SOURCE_VALUES).catch(''),
  possession_time: z.string().default(''),
  description: z.string().default(''),
  confidence: z.number().min(0).max(1).default(0.5),
});
export type AiExtractedRecord = z.infer<typeof aiExtractedRecordSchema>;

export const aiSkippedRecordSchema = z.object({
  sourceIndex: z.number().int().nonnegative(),
  reason: z.string().default('Missing both email and mobile number'),
});
export type AiSkippedRecord = z.infer<typeof aiSkippedRecordSchema>;

/** The full strict-JSON contract the AI provider adapters must parse from the model output. */
export const aiExtractionResponseSchema = z.object({
  records: z.array(aiExtractedRecordSchema).default([]),
  skipped: z.array(aiSkippedRecordSchema).default([]),
});
export type AiExtractionResponse = z.infer<typeof aiExtractionResponseSchema>;

/** A CRM record enriched with provenance, as returned by the API to the frontend. */
export const crmRecordSchema = aiExtractedRecordSchema
  .omit({ sourceIndex: true })
  .extend({
    rowNumber: z.number().int().nonnegative(),
  });
export type CrmRecord = z.infer<typeof crmRecordSchema>;

export const skippedRecordSchema = z.object({
  rowNumber: z.number().int().nonnegative(),
  raw: rawRecordSchema,
  reason: z.string(),
});
export type SkippedRecord = z.infer<typeof skippedRecordSchema>;

export const importJobStatusSchema = z.enum([
  'queued',
  'parsing',
  'extracting',
  'completed',
  'failed',
]);
export type ImportJobStatus = z.infer<typeof importJobStatusSchema>;

export const importProgressEventSchema = z.object({
  jobId: z.string(),
  status: importJobStatusSchema,
  totalRows: z.number().int().nonnegative(),
  totalBatches: z.number().int().nonnegative(),
  completedBatches: z.number().int().nonnegative(),
  processedRows: z.number().int().nonnegative(),
  importedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  failedBatches: z.number().int().nonnegative(),
  retryCount: z.number().int().nonnegative(),
  percentage: z.number().min(0).max(100),
  message: z.string(),
  updatedAt: z.string(),
});
export type ImportProgressEvent = z.infer<typeof importProgressEventSchema>;

export const importResultSchema = importProgressEventSchema.extend({
  fileName: z.string(),
  aiProvider: z.string(),
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  durationMs: z.number().nullable(),
  records: z.array(crmRecordSchema),
  skipped: z.array(skippedRecordSchema),
  error: z.string().nullable().optional(),
});
export type ImportResult = z.infer<typeof importResultSchema>;

export const importUploadResponseSchema = z.object({
  jobId: z.string(),
  fileName: z.string(),
  totalRows: z.number().int().nonnegative(),
  totalBatches: z.number().int().nonnegative(),
  headers: z.array(z.string()),
  status: importJobStatusSchema,
});
export type ImportUploadResponse = z.infer<typeof importUploadResponseSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
