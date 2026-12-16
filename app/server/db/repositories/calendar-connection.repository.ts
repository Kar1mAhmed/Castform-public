import { execute, queryFirst } from '../query';

/** A `Calendar` row as stored: tokens are encrypted (see app/server/crypto.ts). */
export interface CalendarConnectionRow {
  id: number;
  user_id: string;
  email: string;
  access_token: string;
  refresh_token: string;
  provider: string;
  expires_at: number;
  connected_at: number;
  bookings_count: number | null;
}

export type CalendarConnectionInput = Omit<CalendarConnectionRow, 'id' | 'bookings_count'> & { bookings_count: number };

export function findByUserId(userId: string) {
  return queryFirst<CalendarConnectionRow>('SELECT * FROM Calendar WHERE user_id = ?', userId);
}

export async function insert(row: CalendarConnectionInput) {
  const result = await execute(
    `INSERT INTO Calendar (user_id, email, access_token, refresh_token, provider, expires_at, connected_at, bookings_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    row.user_id,
    row.email,
    row.access_token,
    row.refresh_token,
    row.provider,
    row.expires_at,
    row.connected_at,
    row.bookings_count,
  );
  if (!result.success) throw new Error('Failed to create calendar connection in database');
}

export async function update(row: CalendarConnectionInput) {
  const result = await execute(
    `UPDATE Calendar
        SET email = ?, access_token = ?, refresh_token = ?, provider = ?, expires_at = ?, connected_at = ?, bookings_count = ?
      WHERE user_id = ?`,
    row.email,
    row.access_token,
    row.refresh_token,
    row.provider,
    row.expires_at,
    row.connected_at,
    row.bookings_count,
    row.user_id,
  );
  if (!result.success) throw new Error('Failed to update calendar connection in database');
}

export async function deleteByUserId(userId: string) {
  await execute('DELETE FROM Calendar WHERE user_id = ?', userId);
}
