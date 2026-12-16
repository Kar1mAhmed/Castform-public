import type { AccessibleAccount, PendingInvitation, TeamInvitation } from '@/lib/types';
import type { TeamMember } from '../api';

/** An invitation to someone who has not signed up yet has no `member_id`. */
export function isPendingInvitation(member: TeamMember): member is PendingInvitation {
  return !('member_id' in member);
}

/** Identifier `DELETE /api/team/remove` expects: user id, or email for pending invites. */
export function getMemberId(member: TeamMember): string {
  return isPendingInvitation(member) ? member.member_email : member.member_id;
}

export function getJoinedDate(member: TeamMember): string | null {
  return isPendingInvitation(member) ? null : (member as TeamInvitation).joined_at || null;
}

/** Value stored by ContextProvider for an account: `personal` or `team:<ownerId>`. */
export function contextValueFor(account: AccessibleAccount): string {
  return account.isOwner ? 'personal' : `team:${account.id}`;
}

export function formatTeamDate(value: string): string {
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
