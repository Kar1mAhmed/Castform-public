import { batch, execute, queryAll } from '../query';
import type { Contact } from '@/lib/types';

/**
 * Data access for the `Contacts` table.
 *
 * Contacts have no owner column; ownership goes through their list
 * (`Contacts.list_id -> ContactLists.user_id`). Statements that act on a
 * contact by id therefore join through ContactLists so that one account
 * can never touch another account's contacts.
 */

/** Columns written for a new contact. */
export interface NewContact {
  name: string;
  phone_number: string;
  email: string | null;
  info: string | null;
}

/** D1 allows at most 100 bound parameters per statement. */
const D1_MAX_PARAMS = 100;
const INSERT_COLUMNS = 6;
const INSERT_ROWS_PER_STATEMENT = Math.floor(D1_MAX_PARAMS / INSERT_COLUMNS);

const OWNED_BY = 'list_id IN (SELECT id FROM ContactLists WHERE user_id = ?)';

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

export function listByList(listId: number | string): Promise<Contact[]> {
  return queryAll<Contact>('SELECT * FROM Contacts WHERE list_id = ?', listId);
}

/** Phone numbers already stored in a list (used to skip duplicates on import). */
export async function phoneNumbersInList(listId: number | string): Promise<Set<string>> {
  const rows = await queryAll<{ phone_number: string }>(
    'SELECT phone_number FROM Contacts WHERE list_id = ?',
    listId,
  );
  return new Set(rows.map((r) => r.phone_number));
}

export async function create(listId: number | string, contact: NewContact): Promise<void> {
  await execute(
    'INSERT INTO Contacts (id, name, phone_number, list_id, email, info) VALUES (?, ?, ?, ?, ?, ?)',
    crypto.randomUUID(),
    contact.name,
    contact.phone_number,
    listId,
    contact.email,
    contact.info,
  );
}

/**
 * Inserts many contacts into one list in a single atomic D1 batch, using
 * multi-row INSERTs sized to stay under D1's bound-parameter limit.
 */
export async function createMany(listId: number | string, contacts: NewContact[]): Promise<void> {
  if (contacts.length === 0) return;
  const statements = chunk(contacts, INSERT_ROWS_PER_STATEMENT).map((rows) => ({
    sql: `INSERT INTO Contacts (id, name, phone_number, list_id, email, info) VALUES ${rows
      .map(() => '(?, ?, ?, ?, ?, ?)')
      .join(', ')}`,
    params: rows.flatMap((c) => [crypto.randomUUID(), c.name, c.phone_number, listId, c.email, c.info]),
  }));
  await batch(statements);
}

/** Updates a contact owned by `accountId`. Returns the number of rows changed. */
export async function updateOwned(contactId: string, accountId: string, data: NewContact): Promise<number> {
  const { meta } = await execute(
    `UPDATE Contacts SET name = ?, phone_number = ?, email = ?, info = ? WHERE id = ? AND ${OWNED_BY}`,
    data.name,
    data.phone_number,
    data.email,
    data.info,
    contactId,
    accountId,
  );
  return meta.changes ?? 0;
}

/** Deletes a contact owned by `accountId`. Returns the number of rows deleted. */
export async function deleteOwned(contactId: string, accountId: string): Promise<number> {
  const { meta } = await execute(`DELETE FROM Contacts WHERE id = ? AND ${OWNED_BY}`, contactId, accountId);
  return meta.changes ?? 0;
}

/**
 * Deletes the given contact ids from one list (whose ownership the caller
 * has already checked). Ids are chunked to respect D1's parameter limit and
 * all chunks run in one atomic batch. Returns the number of rows deleted.
 */
export async function deleteManyFromList(listId: number | string, contactIds: string[]): Promise<number> {
  if (contactIds.length === 0) return 0;
  const statements = chunk(contactIds, D1_MAX_PARAMS - 1).map((ids) => ({
    sql: `DELETE FROM Contacts WHERE id IN (${ids.map(() => '?').join(', ')}) AND list_id = ?`,
    params: [...ids, listId],
  }));
  const results = await batch(statements);
  return results.reduce((sum, r) => sum + (r.meta.changes ?? 0), 0);
}
