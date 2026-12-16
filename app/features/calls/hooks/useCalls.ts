'use client';

import { useCallback } from 'react';
import { useResource } from '@/hooks/useResource';
import { callsApi, type CallWithDetails } from '../api';

const EMPTY: CallWithDetails[] = [];

/** All calls of the active account. */
export function useCalls() {
  const { data, ...rest } = useResource(callsApi.list, { initialData: EMPTY });
  return { calls: data ?? EMPTY, ...rest };
}

/** Call history of one contact; loads only while `contactId` is set. */
export function useContactCalls(contactId: string | null | undefined) {
  const fetcher = useCallback(
    () => (contactId ? callsApi.listForContact(contactId) : Promise.resolve(EMPTY)),
    [contactId],
  );
  const { data, ...rest } = useResource(fetcher, { enabled: !!contactId, initialData: EMPTY });
  return { calls: data ?? EMPTY, ...rest };
}
