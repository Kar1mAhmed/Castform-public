import { execute, queryAll, queryFirst } from '../query';
import type { PendingInvitation } from '@/lib/types';

/**
 * Data access for the `PendingInvitations` table: invitations sent to email
 * addresses that do not have an account yet.
 */

export type PendingInvitationWithOwner = PendingInvitation & { owner_name: string; owner_email: string };

export function findById(id: string) {
  return queryFirst<PendingInvitation>('SELECT * FROM PendingInvitations WHERE id = ?', id);
}

export function findByOwnerAndEmail(ownerId: string, email: string) {
  return queryFirst<PendingInvitation>(
    'SELECT * FROM PendingInvitations WHERE owner_id = ? AND member_email = ?',
    ownerId,
    email,
  );
}

/** A pending, unexpired invitation with this id addressed to `email`. */
export function findOpenByIdAndEmail(id: string, email: string) {
  return queryFirst<PendingInvitation>(
    `SELECT * FROM PendingInvitations
      WHERE id = ? AND member_email = ? AND status = 'pending' AND expires_at > datetime('now')`,
    id,
    email,
  );
}

export function listPendingByOwner(ownerId: string) {
  return queryAll<PendingInvitation>(
    "SELECT * FROM PendingInvitations WHERE owner_id = ? AND status = 'pending' ORDER BY invited_at DESC",
    ownerId,
  );
}

/** Pending, unexpired invitations for an email address. */
export function listOpenByEmail(email: string) {
  return queryAll<PendingInvitation>(
    `SELECT * FROM PendingInvitations
      WHERE member_email = ? AND status = 'pending' AND expires_at > datetime('now')`,
    email,
  );
}

/** Pending, unexpired invitations for an email address, with the inviting owner's name and email. */
export function listOpenByEmailWithOwner(email: string) {
  return queryAll<PendingInvitationWithOwner>(
    `SELECT p.*, u.name as owner_name, u.email as owner_email
       FROM PendingInvitations p
       JOIN Users u ON p.owner_id = u.id
      WHERE p.member_email = ? AND p.status = 'pending' AND p.expires_at > datetime('now')
      ORDER BY p.invited_at DESC`,
    email,
  );
}

export async function insertPending(row: { id: string; ownerId: string; memberEmail: string; expiresAt: string }) {
  const result = await execute(
    `INSERT INTO PendingInvitations (id, owner_id, member_email, status, expires_at)
     VALUES (?, ?, ?, 'pending', ?)`,
    row.id,
    row.ownerId,
    row.memberEmail,
    row.expiresAt,
  );
  return result.success;
}

/** SQL for marking an invitation as accepted; used inside batches. */
export function markAcceptedStatement(id: string) {
  return {
    sql: "UPDATE PendingInvitations SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP WHERE id = ?",
    params: [id],
  };
}

/** Deletes an invitation owned by `ownerId` for `email`. Returns true if a row was deleted. */
export async function deleteByOwnerAndEmail(ownerId: string, email: string) {
  const result = await execute('DELETE FROM PendingInvitations WHERE owner_id = ? AND member_email = ?', ownerId, email);
  return (result.meta?.changes ?? 0) > 0;
}

export async function deleteById(id: string) {
  await execute('DELETE FROM PendingInvitations WHERE id = ?', id);
}
