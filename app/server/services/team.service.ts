import { batch } from '../db/query';
import * as teamRepo from '../db/repositories/team.repository';
import * as invitationRepo from '../db/repositories/invitation.repository';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../http/errors';
import { logger } from '../logger';
import { getUserByEmail } from '@/server/services/user.service';
import type { AccessibleAccount, PendingInvitation, TeamInvitation } from '@/lib/types';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function invitationExpiry(): string {
  return new Date(Date.now() + INVITATION_TTL_MS).toISOString();
}

/** D1 stores either ISO strings or `YYYY-MM-DD HH:MM:SS` (UTC); both parse here. */
function isExpired(expiresAt: string): boolean {
  const time = Date.parse(expiresAt.includes('T') ? expiresAt : `${expiresAt.replace(' ', 'T')}Z`);
  return Number.isFinite(time) && time <= Date.now();
}

/** The user's own account followed by every team account they are an active member of. */
export async function getAccessibleAccounts(userId: string): Promise<AccessibleAccount[]> {
  const own = await teamRepo.findAccountById(userId);
  if (!own) return [];
  const teams = await teamRepo.listOwnerAccountsForMember(userId);
  return [{ ...own, isOwner: true }, ...teams.map((account) => ({ ...account, isOwner: false }))];
}

/**
 * Invites an email address to the owner's team. Existing users get a `Team`
 * row; unknown emails get a `PendingInvitations` row that is converted when
 * they sign up.
 */
export async function sendTeamInvitation(
  ownerId: string,
  memberEmail: string,
): Promise<TeamInvitation | PendingInvitation> {
  const memberUser = await getUserByEmail(memberEmail);

  if (memberUser) {
    const existing = await teamRepo.findByOwnerAndMember(ownerId, memberUser.id);
    if (existing?.status === 'active') throw new ConflictError('User is already a team member');
    if (existing?.status === 'pending' && !isExpired(existing.expires_at)) {
      throw new ConflictError('Invitation already sent to this user');
    }
    // (owner_id, member_id) is unique: replace an expired or refused invitation.
    if (existing) await teamRepo.deleteById(existing.id);

    const id = crypto.randomUUID();
    const created = await teamRepo.insertPending({
      id,
      ownerId,
      memberId: memberUser.id,
      memberEmail,
      expiresAt: invitationExpiry(),
    });
    const invitation = created ? await teamRepo.findById(id) : null;
    if (!invitation) throw new Error('Failed to create team invitation');
    return invitation;
  }

  const existing = await invitationRepo.findByOwnerAndEmail(ownerId, memberEmail);
  if (existing?.status === 'accepted') throw new ConflictError('Invitation already accepted');
  if (existing?.status === 'pending' && !isExpired(existing.expires_at)) {
    throw new ConflictError('Invitation already sent to this email');
  }
  // (owner_id, member_email) is unique: replace an expired invitation.
  if (existing) await invitationRepo.deleteById(existing.id);

  const id = crypto.randomUUID();
  const created = await invitationRepo.insertPending({ id, ownerId, memberEmail, expiresAt: invitationExpiry() });
  const invitation = created ? await invitationRepo.findById(id) : null;
  if (!invitation) throw new Error('Failed to create pending invitation');
  return invitation;
}

/**
 * Invitation sent from the HTTP API: the caller must be acting in their own
 * (personal) context and cannot invite themselves.
 */
export async function inviteMember(
  caller: { userId: string; email?: string | null; accountId: string },
  memberEmail: string,
) {
  if (caller.email && memberEmail.trim().toLowerCase() === caller.email.trim().toLowerCase()) {
    throw new BadRequestError('Cannot invite yourself');
  }
  if (caller.accountId !== caller.userId) throw new ForbiddenError('Only team owners can send invitations');
  return sendTeamInvitation(caller.userId, memberEmail);
}

/** Members and invitations of the owner's team; `Team` rows win over pending invitations for the same email. */
export async function getTeamMembers(ownerId: string): Promise<(TeamInvitation | PendingInvitation)[]> {
  const [members, pending] = await Promise.all([
    teamRepo.listByOwner(ownerId),
    invitationRepo.listPendingByOwner(ownerId),
  ]);

  const seen = new Set(members.map((m) => m.member_email));
  const combined: (TeamInvitation | PendingInvitation)[] = [...members];
  for (const invitation of pending) {
    if (!seen.has(invitation.member_email)) {
      combined.push(invitation);
      seen.add(invitation.member_email);
    }
  }
  return combined;
}

export function getUserInvitations(userId: string): Promise<TeamInvitation[]> {
  return teamRepo.listPendingForMember(userId);
}

export function getPendingInvitationsByEmail(email: string) {
  return invitationRepo.listOpenByEmailWithOwner(email);
}

export function acceptTeamInvitation(invitationId: string, userId: string): Promise<boolean> {
  return teamRepo.activatePending(invitationId, userId);
}

export function refuseTeamInvitation(invitationId: string, userId: string): Promise<boolean> {
  return teamRepo.deletePendingForMember(invitationId, userId);
}

/** Removes a member (by user id) or a pending invitation (by email) from the owner's team. */
export async function removeTeamMember(ownerId: string, memberId: string): Promise<boolean> {
  if (await teamRepo.deleteByOwnerAndMember(ownerId, memberId)) return true;
  return invitationRepo.deleteByOwnerAndEmail(ownerId, memberId);
}

/** True when the user is the account itself or an active member of its team. */
export async function hasAccountAccess(userId: string, accountId: string): Promise<boolean> {
  if (userId === accountId) return true;
  try {
    return await teamRepo.isActiveMemberOf(accountId, userId);
  } catch (error) {
    logger.error('Failed to check account access', error);
    return false;
  }
}

/** True when the user is covered by an owner's active, call-enabled subscription. */
export async function isActiveTeamMember(userId: string): Promise<boolean> {
  try {
    return await teamRepo.hasBillableTeamMembership(userId);
  } catch (error) {
    logger.error('Failed to check team membership', error);
    return false;
  }
}

export function cleanupExpiredInvitations(): Promise<number> {
  return teamRepo.deleteExpiredPending();
}

async function convertInvitation(invitation: PendingInvitation, userId: string, email: string) {
  await batch([
    teamRepo.insertActiveStatement({
      id: crypto.randomUUID(),
      ownerId: invitation.owner_id,
      memberId: userId,
      memberEmail: email,
      invitedAt: invitation.invited_at,
      expiresAt: invitation.expires_at,
      joinedAt: new Date().toISOString(),
    }),
    invitationRepo.markAcceptedStatement(invitation.id),
  ]);
}

/** Called at sign-up: turns every open invitation for the email into an active membership. */
export async function convertPendingInvitationsToTeamMembership(email: string, userId: string): Promise<boolean> {
  const invitations = await invitationRepo.listOpenByEmail(email);
  if (invitations.length === 0) return false;
  for (const invitation of invitations) {
    await convertInvitation(invitation, userId, email);
  }
  logger.info('Converted pending invitations to team memberships', { userId, count: invitations.length });
  return true;
}

/** Accepts a `PendingInvitations` invitation addressed to the user's email. */
export async function acceptPendingInvitation(invitationId: string, userId: string, userEmail: string): Promise<boolean> {
  const invitation = await invitationRepo.findOpenByIdAndEmail(invitationId, userEmail);
  if (!invitation) return false;
  await convertInvitation(invitation, userId, userEmail);
  return true;
}

/**
 * Accepts an invitation by id, whether it is a `Team` invitation for this
 * user or a pending email invitation addressed to them. Returns the owner id.
 */
export async function acceptInvitation(
  invitationId: string,
  user: { id: string; email: string },
): Promise<{ ownerId: string | null }> {
  if (await acceptTeamInvitation(invitationId, user.id)) {
    const membership = await teamRepo.findById(invitationId);
    return { ownerId: membership?.member_id === user.id ? membership.owner_id : null };
  }

  const pending = await invitationRepo.findOpenByIdAndEmail(invitationId, user.email);
  if (pending && (await acceptPendingInvitation(invitationId, user.id, user.email))) {
    return { ownerId: pending.owner_id };
  }

  throw new NotFoundError('Invitation not found or expired');
}
