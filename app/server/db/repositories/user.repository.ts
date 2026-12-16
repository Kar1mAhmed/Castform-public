import type { User } from '@/lib/types';
import { batch, execute, nowIso, queryFirst } from '../query';

/**
 * Data access for the `Users` table. This is the only place that holds
 * user-related SQL.
 */

export interface NewUserRow {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface NewCredentialsUserRow {
  id: string;
  name: string;
  email: string;
  username: string;
  passwordHash: string;
}

export type UserProfileUpdate = Partial<Pick<User, 'name' | 'email' | 'image'>>;

const DEFAULT_CONTACT_LIST = {
  name: 'My Contact List',
  description: 'A default list for your contacts.',
};

/** Statement that creates the default contact list every new account starts with. */
function defaultContactListStatement(userId: string) {
  const now = nowIso();
  return {
    sql: 'INSERT INTO ContactLists (name, description, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    params: [DEFAULT_CONTACT_LIST.name, DEFAULT_CONTACT_LIST.description, userId, now, now],
  };
}

export function findUserById(id: string): Promise<User | null> {
  return queryFirst<User>('SELECT * FROM Users WHERE id = ?', id);
}

export function findUserByEmail(email: string): Promise<User | null> {
  return queryFirst<User>('SELECT * FROM Users WHERE email = ?', email);
}

export function findUserByUsername(username: string): Promise<User | null> {
  return queryFirst<User>('SELECT * FROM Users WHERE username = ?', username);
}

/** Inserts a user row (OAuth users; `auth_provider` keeps its column default). */
export async function insertUser(row: NewUserRow): Promise<void> {
  await execute(
    'INSERT INTO Users (id, name, email, image) VALUES (?, ?, ?, ?)',
    row.id,
    row.name,
    row.email,
    row.image ?? null,
  );
}

/** Creates the default contact list for an existing user. */
export async function insertDefaultContactList(userId: string): Promise<void> {
  const { sql, params } = defaultContactListStatement(userId);
  await execute(sql, ...params);
}

/** Atomically inserts a username/password user together with their default contact list. */
export async function insertCredentialsUserWithDefaults(row: NewCredentialsUserRow): Promise<void> {
  await batch([
    {
      sql: `INSERT INTO Users (id, name, email, username, password_hash, auth_provider)
            VALUES (?, ?, ?, ?, ?, 'credentials')`,
      params: [row.id, row.name, row.email, row.username, row.passwordHash],
    },
    defaultContactListStatement(row.id),
  ]);
}

/**
 * Updates the given profile fields and bumps `updated_at`.
 * Returns false when there was nothing to update.
 */
export async function updateUserProfile(userId: string, updates: UserProfileUpdate): Promise<boolean> {
  // Column names come from this fixed whitelist, never from caller input.
  const columns = (['name', 'email', 'image'] as const).filter((c) => updates[c] !== undefined);
  if (columns.length === 0) return false;

  const assignments = columns.map((c) => `${c} = ?`).join(', ');
  await execute(
    `UPDATE Users SET ${assignments}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    ...columns.map((c) => updates[c]),
    userId,
  );
  return true;
}

/** Deletes a user. Returns true when a row was removed. */
export async function deleteUserById(userId: string): Promise<boolean> {
  const result = await execute('DELETE FROM Users WHERE id = ?', userId);
  return (result.meta?.changes ?? 0) > 0;
}
