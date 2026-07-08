import type { AiExtractionResponse, RawRecord } from '@csv-importer/shared';

export interface AiBatchInput {
  jobId: string;
  batchIndex: number;
  headers: string[];
  rows: RawRecord[];
}

export interface AiBatchOutput {
  response: AiExtractionResponse;
  rawText: string;
  latencyMs: number;
  model: string;
  promptVersion: string;
}

/**
 * Every AI vendor (OpenAI, Gemini, Claude, or a local mock) implements this
 * single method. The batch engine, prompt content, and JSON validation are
 * 100% shared — an adapter's only job is "take (system, user) text, call the
 * vendor SDK, hand back raw text". This is what makes switching providers a
 * one-line env var change instead of a code change.
 */
export interface AiProvider {
  readonly name: string;
  extractBatch(input: AiBatchInput): Promise<AiBatchOutput>;
}

export class AiProviderError extends Error {
  readonly retryable: boolean;
  readonly cause_?: unknown;

  constructor(message: string, options: { retryable: boolean; cause?: unknown }) {
    super(message);
    this.name = 'AiProviderError';
    this.retryable = options.retryable;
    this.cause_ = options.cause;
  }
}
