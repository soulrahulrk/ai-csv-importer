'use client';

import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/**
 * Replaces the classic `useState(false) + useEffect(() => setState(true))`
 * hydration-guard pattern. That pattern calls setState synchronously inside
 * an effect, which the React Compiler flags as a cascading-render risk.
 * `useSyncExternalStore` reports `false` for the server snapshot and `true`
 * on the client without ever touching setState.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}
