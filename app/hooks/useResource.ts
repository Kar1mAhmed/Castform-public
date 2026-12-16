'use client';

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { getErrorMessage } from '@/lib/api-client';

export interface UseResourceOptions<T> {
  /** Skip loading while `false` (e.g. until a modal opens or an id is known). Defaults to `true`. */
  enabled?: boolean;
  /** Value of `data` before the first successful load. */
  initialData?: T;
}

export interface UseResourceResult<T> {
  data: T | undefined;
  /** Message of the last load error, or `null`. */
  error: string | null;
  /** `true` while a load is in flight. */
  isLoading: boolean;
  /** Re-run the fetcher. Resolves once the new data (or error) is stored. */
  reload: () => Promise<void>;
  /** Locally update the cached data (optimistic updates, appending created items…). */
  setData: Dispatch<SetStateAction<T | undefined>>;
}

/**
 * Load async data with loading / error state.
 *
 * `fetcher` must be referentially stable (a module-level function or a
 * `useCallback`); the resource reloads whenever it changes. Responses from
 * superseded requests are ignored, so fast-changing inputs cannot race.
 */
export function useResource<T>(
  fetcher: () => Promise<T>,
  { enabled = true, initialData }: UseResourceOptions<T> = {},
): UseResourceResult<T> {
  const [data, setData] = useState<T | undefined>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err));
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    void load();
    const requests = requestId;
    return () => {
      // Invalidate in-flight requests when inputs change or on unmount.
      requests.current++;
    };
  }, [enabled, load]);

  return { data, error, isLoading, reload: load, setData };
}
