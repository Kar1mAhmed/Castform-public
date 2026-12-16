import { apiRequest } from '@/lib/api-client';
import type { AccessibleAccount, PendingInvitation, TeamInvitation } from '@/lib/types';

/** A member row: an accepted/pending invitation, or an invite to someone not signed up yet. */
export type TeamMember = TeamInvitation | PendingInvitation;

export const teamApi = {
  /** `GET /api/team/members` */
  members: async (): Promise<TeamMember[]> =>
    (await apiRequest<{ members: TeamMember[] }>('/api/team/members')).members,

  /** `GET /api/team/invitations` — invitations addressed to the current user. */
  invitations: async (): Promise<TeamInvitation[]> =>
    (await apiRequest<{ invitations: TeamInvitation[] }>('/api/team/invitations')).invitations,

  /** `GET /api/team/accessible-accounts` */
  accessibleAccounts: async (): Promise<AccessibleAccount[]> =>
    (await apiRequest<{ accounts: AccessibleAccount[] }>('/api/team/accessible-accounts')).accounts,

  /** `POST /api/team/invite` */
  invite: (email: string) =>
    apiRequest<unknown>('/api/team/invite', {
      method: 'POST',
      json: { email },
      errorMessage: 'Failed to send invitation',
    }),

  /** `POST /api/team/accept` */
  accept: (invitationId: string) =>
    apiRequest<unknown>('/api/team/accept', {
      method: 'POST',
      json: { invitationId },
      errorMessage: 'Failed to accept invitation',
    }),

  /** `DELETE /api/team/refuse` */
  refuse: (invitationId: string) =>
    apiRequest<unknown>('/api/team/refuse', {
      method: 'DELETE',
      json: { invitationId },
      errorMessage: 'Failed to refuse invitation',
    }),

  /** `DELETE /api/team/remove` — `memberId` is the user id, or the email for pending invites. */
  remove: (memberId: string) =>
    apiRequest<unknown>('/api/team/remove', {
      method: 'DELETE',
      json: { memberId },
      errorMessage: 'Failed to remove team member',
    }),
};
