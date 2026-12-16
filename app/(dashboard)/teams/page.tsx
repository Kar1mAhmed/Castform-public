'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useActiveContext } from '@/components/providers/ContextProvider';
import { getErrorMessage } from '@/lib/api-client';
import { teamApi, type TeamMember } from '@/features/team/api';
import { useTeam } from '@/features/team/hooks/useTeam';
import { getMemberId } from '@/features/team/lib/members';
import { AccessibleAccountsCard } from '@/features/team/components/AccessibleAccountsCard';
import { ReceivedInvitationsCard } from '@/features/team/components/ReceivedInvitationsCard';
import { InviteMemberCard } from '@/features/team/components/InviteMemberCard';
import { TeamMembersCard } from '@/features/team/components/TeamMembersCard';
import { ConfirmDialog, PageHeader, Skeleton } from '@/components/ui';
import { ErrorState } from '@/features/shared/ui';

export default function TeamsPage() {
  const { members, invitations, accounts, isLoading, error, reload } = useTeam();
  const { activeContext, switchContext } = useActiveContext();
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleInvite = async (email: string) => {
    try {
      await teamApi.invite(email);
      toast.success('Invitation sent successfully!');
      void reload();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send invitation'));
      return false;
    }
  };

  const answerInvitation = async (invitationId: string, accept: boolean) => {
    setAnsweringId(invitationId);
    try {
      if (accept) {
        await teamApi.accept(invitationId);
        toast.success('Invitation accepted!');
      } else {
        await teamApi.refuse(invitationId);
        toast.success('Invitation refused');
      }
      void reload();
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          accept ? 'Failed to accept invitation' : 'Failed to refuse invitation',
        ),
      );
    } finally {
      setAnsweringId(null);
    }
  };

  const confirmRemove = async () => {
    if (!memberToRemove) return;
    setIsRemoving(true);
    try {
      await teamApi.remove(getMemberId(memberToRemove));
      toast.success('Team member removed');
      setMemberToRemove(null);
      void reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove team member'));
    } finally {
      setIsRemoving(false);
    }
  };

  // Keep showing the current data while refreshing after an action.
  const isFirstLoad = isLoading && members.length === 0 && accounts.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Teams" description="Manage your team members and invitations" />

      {isFirstLoad ? (
        <div className="grid gap-6 md:grid-cols-2" role="status" aria-label="Loading team data">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState title="Couldn't load team data" message={error} onRetry={reload} />
      ) : (
        <>
          {accounts.length > 1 && (
            <AccessibleAccountsCard
              accounts={accounts}
              activeContext={activeContext}
              onSwitch={switchContext}
            />
          )}

          {invitations.length > 0 && (
            <ReceivedInvitationsCard
              invitations={invitations}
              pendingId={answeringId}
              onAccept={(id) => void answerInvitation(id, true)}
              onRefuse={(id) => void answerInvitation(id, false)}
            />
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <InviteMemberCard onInvite={handleInvite} />
            <TeamMembersCard members={members} onRemove={setMemberToRemove} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!memberToRemove}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title="Remove team member?"
        description={`${memberToRemove?.member_email ?? 'This member'} will lose access to your account.`}
        confirmText="Remove"
        loading={isRemoving}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
