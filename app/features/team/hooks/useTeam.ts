'use client';

import { useResource } from '@/hooks/useResource';
import type { AccessibleAccount, TeamInvitation } from '@/lib/types';
import { teamApi, type TeamMember } from '../api';

export interface TeamData {
  members: TeamMember[];
  invitations: TeamInvitation[];
  accounts: AccessibleAccount[];
}

const EMPTY: TeamData = { members: [], invitations: [], accounts: [] };

/**
 * Load members, received invitations and accessible accounts in parallel.
 * Each section degrades independently; the load only fails if all three do.
 */
async function loadTeam(): Promise<TeamData> {
  const [members, invitations, accounts] = await Promise.allSettled([
    teamApi.members(),
    teamApi.invitations(),
    teamApi.accessibleAccounts(),
  ]);

  if (
    members.status === 'rejected' &&
    invitations.status === 'rejected' &&
    accounts.status === 'rejected'
  ) {
    throw members.reason;
  }

  return {
    members: members.status === 'fulfilled' ? members.value : [],
    invitations: invitations.status === 'fulfilled' ? invitations.value : [],
    accounts: accounts.status === 'fulfilled' ? accounts.value : [],
  };
}

export function useTeam() {
  const { data, error, isLoading, reload } = useResource(loadTeam, { initialData: EMPTY });
  const team = data ?? EMPTY;
  return { ...team, error, isLoading, reload };
}
