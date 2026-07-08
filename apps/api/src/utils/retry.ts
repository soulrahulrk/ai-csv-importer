export interface RetryOptions {
  maxRetries: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Called before each retry attempt (not called on the first, non-retry attempt). */
  onRetry?: (attempt: number, error: unknown) => void;
  /** Return false to abort retrying immediately (e.g. non-retryable errors like invalid API key). */
  shouldRetry?: (error: unknown) => boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs `fn` with exponential backoff + full jitter. Retries up to `maxRetries`
 * times (so `maxRetries + 1` total attempts). Used to ride out transient AI
 * provider failures (rate limits, timeouts, 5xx) without failing an entire batch.
 */
export async function withRetry<T>(fn: (attempt: number) => Promise<T>, options: RetryOptions): Promise<T> {
  const { maxRetries, baseDelayMs = 500, maxDelayMs = 8_000, onRetry, shouldRetry } = options;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      const canRetry = attempt < maxRetries && (shouldRetry ? shouldRetry(error) : true);
      if (!canRetry) break;

      const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      const jitter = Math.random() * exponential * 0.5;
      onRetry?.(attempt + 1, error);
      await sleep(exponential * 0.5 + jitter);
    }
  }
  throw lastError;
}
