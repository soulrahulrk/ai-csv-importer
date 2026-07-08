/**
 * Best-effort classification of vendor SDK errors: network/timeout errors and
 * 429/5xx responses are worth retrying (transient); 4xx auth/validation
 * errors are not (retrying a bad API key just burns time).
 */
export function isRetryableProviderError(error: unknown): boolean {
  const status = (error as { status?: number; statusCode?: number })?.status ??
    (error as { status?: number; statusCode?: number })?.statusCode;

  if (status === undefined) return true;
  if (status === 408 || status === 409 || status === 429) return true;
  return status >= 500;
}
