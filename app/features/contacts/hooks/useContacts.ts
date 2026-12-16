'use client';

import { useCallback } from 'react';
import { useResource } from '@/hooks/useResource';
import type { Contact, ContactList } from '@/lib/types';
import { contactListsApi, contactsApi } from '../api';

const NO_LISTS: ContactList[] = [];
const NO_CONTACTS: Contact[] = [];

/** Contact lists of the active account. */
export function useContactLists() {
  const { data, ...rest } = useResource(contactListsApi.list, { initialData: NO_LISTS });
  return { lists: data ?? NO_LISTS, ...rest };
}

/** Contacts of one list; idle while `listId` is `null`. */
export function useContacts(listId: number | null) {
  const fetcher = useCallback(
    () => (listId === null ? Promise.resolve(NO_CONTACTS) : contactsApi.list(listId)),
    [listId],
  );
  const { data, ...rest } = useResource(fetcher, {
    enabled: listId !== null,
    initialData: NO_CONTACTS,
  });
  return { contacts: data ?? NO_CONTACTS, ...rest };
}
