import { batch, execute, nowIso, queryAll, queryFirst } from '../query';
import type { ContactList } from '@/lib/types';

/** Data access for the `ContactLists` table. Every query is scoped by owner. */

export function listByOwner(accountId: string): Promise<ContactList[]> {
  return queryAll<ContactList>('SELECT * FROM ContactLists WHERE user_id = ?', accountId);
}

export function findOwned(listId: number | string, accountId: string): Promise<ContactList | null> {
  return queryFirst<ContactList>('SELECT * FROM ContactLists WHERE id = ? AND user_id = ?', listId, accountId);
}

export async function create(accountId: string, name: string, description: string): Promise<void> {
  const now = nowIso();
  await execute(
    'INSERT INTO ContactLists (name, description, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    name,
    description,
    accountId,
    now,
    now,
  );
}

/** Returns the number of rows updated (0 when the list is not owned by `accountId`). */
export async function update(
  listId: number,
  accountId: string,
  name: string,
  description: string | undefined,
): Promise<number> {
  const { meta } = await execute(
    'UPDATE ContactLists SET name = ?, description = COALESCE(?, description) WHERE id = ? AND user_id = ?',
    name,
    description ?? null,
    listId,
    accountId,
  );
  return meta.changes ?? 0;
}

/**
 * Deletes a list and its contacts atomically. D1 does not cascade from
 * ContactLists to Contacts, so the contacts go first.
 */
export async function deleteWithContacts(listId: number, accountId: string): Promise<void> {
  await batch([
    {
      sql: 'DELETE FROM Contacts WHERE list_id IN (SELECT id FROM ContactLists WHERE id = ? AND user_id = ?)',
      params: [listId, accountId],
    },
    { sql: 'DELETE FROM ContactLists WHERE id = ? AND user_id = ?', params: [listId, accountId] },
  ]);
}
