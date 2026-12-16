import { execute, queryAll, queryFirst } from '../query';
import type { AccessibleAccount, TeamInvitation } from '@/lib/types';

/**
 * Data access for the `Team` table: one row per (owner, member) pair, with
 * status `pending` (invited) or `active` (joined).
 */

type AccountRow = Omit<AccessibleAccount, 'isOwner'>;

export type TeamInvitationWithOwner = TeamInvitation & { owner_name: string; owner_email: string };

export function findAccountById(userId: string) {
  return queryFirst<AccountRow>('SELECT id, name, email, image FROM Users WHERE id = ?', userId);
}

/** Accounts (team owners) the user is an active member of. */
export function listOwnerAccountsForMember(memberId: string) {
  return queryAll<AccountRow>(
    `SELECT u.id, u.name, u.email, u.image
       FROM Team t
       JOIN Users u ON t.owner_id = u.id
      WHERE t.member_id = ? AND t.status = 'active'`,
    memberId,
  );
}

export function findById(id: string) {
  return queryFirst<TeamInvitation>('SELECT * FROM Team WHERE id = ?', id);
}

export function findByOwnerAndMember(ownerId: string, memberId: string) {
  return queryFirst<TeamInvitation>('SELECT * FROM Team WHERE owner_id = ? AND member_id = ?', ownerId, memberId);
}

export function listByOwner(ownerId: string) {
  return queryAll<TeamInvitation>('SELECT * FROM Team WHERE owner_id = ? ORDER BY invited_at DESC', ownerId);
}

/** Unexpired pending invitations addressed to a member, with the owner's name and email. */
export function listPendingForMember(memberId: string) {
  return queryAll<TeamInvitationWithOwner>(
    `SELECT t.*, u.name as owner_name, u.email as owner_email
       FROM Team t
       JOIN Users u ON t.owner_id = u.id
      WHERE t.member_id = ? AND t.status = 'pending' AND t.expires_at > datetime('now')
      ORDER BY t.invited_at DESC`,
    memberId,
  );
}

export async function insertPending(row: {
  id: string;
  ownerId: string;
  memberId: string;
  memberEmail: string;
  expiresAt: string;
}) {
  const result = await execute(
    `INSERT INTO Team (id, owner_id, member_id, member_email, status, expires_at)
     VALUES (?, ?, ?, ?, 'pending', ?)`,
    row.id,
    row.ownerId,
    row.memberId,
    row.memberEmail,
    row.expiresAt,
  );
  return result.success;
}

/** SQL for inserting an already-active membership; used inside batches. */
export function insertActiveStatement(row: {
  id: string;
  ownerId: string;
  memberId: string;
  memberEmail: string;
  invitedAt: string;
  expiresAt: string;
  joinedAt: string;
}) {
  return {
    sql: `INSERT INTO Team (id, owner_id, member_id, member_email, status, invited_at, expires_at, joined_at)
          VALUES (?, ?, ?, ?, 'active', ?, ?, ?)`,
    params: [row.id, row.ownerId, row.memberId, row.memberEmail, row.invitedAt, row.expiresAt, row.joinedAt],
  };
}

/** Marks a pending, unexpired invitation addressed to `memberId` as active. Returns true if a row changed. */
export async function activatePending(id: string, memberId: string) {
  const result = await execute(
    `UPDATE Team
        SET status = 'active', joined_at = CURRENT_TIMESTAMP
      WHERE id = ? AND member_id = ? AND status = 'pending' AND expires_at > datetime('now')`,
    id,
    memberId,
  );
  return (result.meta?.changes ?? 0) > 0;
}

/** Deletes a pending invitation addressed to `memberId`. Returns true if a row was deleted. */
export async function deletePendingForMember(id: string, memberId: string) {
  const result = await execute("DELETE FROM Team WHERE id = ? AND member_id = ? AND status = 'pending'", id, memberId);
  return (result.meta?.changes ?? 0) > 0;
}

/** Deletes a membership or invitation owned by `ownerId`. Returns true if a row was deleted. */
export async function deleteByOwnerAndMember(ownerId: string, memberId: string) {
  const result = await execute('DELETE FROM Team WHERE owner_id = ? AND member_id = ?', ownerId, memberId);
  return (result.meta?.changes ?? 0) > 0;
}

export async function isActiveMemberOf(ownerId: string, memberId: string) {
  const row = await queryFirst<{ one: number }>(
    "SELECT 1 as one FROM Team WHERE owner_id = ? AND member_id = ? AND status = 'active'",
    ownerId,
    memberId,
  );
  return row !== null;
}

/** True when the user is an active member of a team whose owner has an active, call-enabled subscription. */
export async function hasBillableTeamMembership(memberId: string) {
  const row = await queryFirst<{ count: number }>(
    `SELECT COUNT(*) as count
       FROM Team t
       JOIN Users u ON t.owner_id = u.id
      WHERE t.member_id = ?
        AND t.status = 'active'
        AND u.subscription_status = 'active'
        AND u.can_make_calls = TRUE`,
    memberId,
  );
  return (row?.count ?? 0) > 0;
}

export async function deleteExpiredPending() {
  const result = await execute("DELETE FROM Team WHERE status = 'pending' AND expires_at <= datetime('now')");
  return result.meta?.changes ?? 0;
}

export async function deleteById(id: string) {
  await execute('DELETE FROM Team WHERE id = ?', id);
}
