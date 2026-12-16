'use client';

import { useCallback, useRef, useState } from 'react';

export interface UseAsyncActionResult<Args extends unknown[], R> {
  /** Run the action. Resolves with its result, or `undefined` when it threw and `onError` handled it. */
  run: (...args: Args) => Promise<R | undefined>;
  /** `true` while the action is running. */
  isPending: boolean;
}

export interface UseAsyncActionOptions<R> {
  onSuccess?: (result: R) => void;
  /** Called with the thrown value; errors are swallowed after this. */
  onError?: (error: unknown) => void;
}

/**
 * Track the pending state of a mutation (save, delete, invite…).
 * The latest `action` / callbacks are always used, so they do not need to be memoised.
 */
export function useAsyncAction<Args extends unknown[], R>(
  action: (...args: Args) => Promise<R>,
  options: UseAsyncActionOptions<R> = {},
): UseAsyncActionResult<Args, R> {
  const [isPending, setIsPending] = useState(false);
  const latest = useRef({ action, options });
  latest.current = { action, options };

  const run = useCallback(async (...args: Args) => {
    setIsPending(true);
    try {
      const result = await latest.current.action(...args);
      latest.current.options.onSuccess?.(result);
      return result;
    } catch (error) {
      if (latest.current.options.onError) {
        latest.current.options.onError(error);
        return undefined;
      }
      throw error;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { run, isPending };
}
