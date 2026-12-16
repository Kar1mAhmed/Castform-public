import { Check, Mail, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { TeamInvitation } from '@/lib/types';
import { formatTeamDate } from '../lib/members';

interface ReceivedInvitationsCardProps {
  invitations: TeamInvitation[];
  /** Id of the invitation currently being answered. */
  pendingId: string | null;
  onAccept: (invitationId: string) => void;
  onRefuse: (invitationId: string) => void;
}

/** Invitations addressed to the current user. */
export function ReceivedInvitationsCard({
  invitations,
  pendingId,
  onAccept,
  onRefuse,
}: ReceivedInvitationsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Mail className="h-5 w-5" aria-hidden="true" />
          Pending Invitations
        </CardTitle>
        <CardDescription>Team invitations waiting for your response</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {invitations.map((invitation) => {
            const busy = pendingId === invitation.id;
            return (
              <li
                key={invitation.id}
                className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900 dark:bg-blue-900/20"
              >
                <div>
                  <p className="font-medium">
                    {invitation.owner_name} invited you to join their team
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {invitation.owner_email} • {formatTeamDate(invitation.invited_at)}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Expires: {formatTeamDate(invitation.expires_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => onAccept(invitation.id)} disabled={busy}>
                    <Check className="mr-1 h-4 w-4" aria-hidden="true" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRefuse(invitation.id)}
                    disabled={busy}
                  >
                    <X className="mr-1 h-4 w-4" aria-hidden="true" />
                    Refuse
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
