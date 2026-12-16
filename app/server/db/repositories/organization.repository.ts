import { execute, queryFirst } from '../query';

export interface OrganizationRow {
  id: string;
  user_id: string;
  name: string;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export function findByUserId(userId: string) {
  return queryFirst<OrganizationRow>('SELECT * FROM Organizations WHERE user_id = ?', userId);
}

export async function insert(row: { id: string; userId: string; name: string; logoUrl: string | null; now: string }) {
  await execute(
    'INSERT INTO Organizations (id, user_id, name, logo_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    row.id,
    row.userId,
    row.name,
    row.logoUrl,
    row.now,
    row.now,
  );
}

export async function updateLogo(userId: string, logoUrl: string | null, now: string) {
  await execute('UPDATE Organizations SET logo_url = ?, updated_at = ? WHERE user_id = ?', logoUrl, now, userId);
}
