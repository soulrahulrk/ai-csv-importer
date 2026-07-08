/**
 * Runs `worker` over `items` with at most `concurrency` tasks in flight at once.
 * Each item's result (or thrown error, captured rather than propagated) is
 * reported through `onSettle` as soon as it finishes, so callers can stream
 * progress instead of waiting for the whole pool to drain.
 */
export async function asyncPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
  onSettle?: (result: { index: number; value?: R; error?: unknown }) => void,
): Promise<Array<{ index: number; value?: R; error?: unknown }>> {
  const results: Array<{ index: number; value?: R; error?: unknown }> = new Array(items.length);
  let cursor = 0;

  async function runNext(): Promise<void> {
    const index = cursor;
    cursor += 1;
    if (index >= items.length) return;

    const item = items[index] as T;
    try {
      const value = await worker(item, index);
      const settled = { index, value };
      results[index] = settled;
      onSettle?.(settled);
    } catch (error) {
      const settled = { index, error };
      results[index] = settled;
      onSettle?.(settled);
    }
    await runNext();
  }

  const poolSize = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: poolSize }, () => runNext()));

  return results;
}
