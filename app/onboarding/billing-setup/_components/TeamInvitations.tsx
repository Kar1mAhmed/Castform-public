'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { PendingInvitation } from './types';

interface TeamInvitationsProps {
  invitations: PendingInvitation[];
  onAccept: (id: string) => Promise<void>;
  onDecline: (id: string) => Promise<void>;
  disabled?: boolean;
}

/** Pending team invitations: joining a team skips the subscription step. */
export function TeamInvitations({ invitations, onAccept, onDecline, disabled }: TeamInvitationsProps) {
  const [pending, setPending] = useState<{ id: string; action: 'accept' | 'decline' } | null>(null);

  const run = async (id: string, action: 'accept' | 'decline') => {
    setPending({ id, action });
    try {
      await (action === 'accept' ? onAccept(id) : onDecline(id));
    } finally {
      setPending(null);
    }
  };

  return (
    <section aria-labelledby="invitations-heading" className="rounded-xl border border-primary/20 bg-primary-soft/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-card text-primary">
          <Users className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <h2 id="invitations-heading" className="text-lg font-bold">
            {invitations.length === 1 ? 'You’ve been invited to a team' : `You’ve been invited to ${invitations.length} teams`}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Join a team to use Castform under the team owner’s plan. You won’t need a subscription of your own.
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-2">
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="font-semibold">{invitation.owner_name}’s team</p>
              <p className="truncate text-sm text-muted-foreground">
                {invitation.owner_email}, invited {format(new Date(invitation.invited_at), 'MMM d, yyyy')}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={disabled || pending !== null}
                loading={pending?.id === invitation.id && pending.action === 'decline'}
                onClick={() => run(invitation.id, 'decline')}
              >
                Decline
              </Button>
              <Button
                size="sm"
                disabled={disabled || pending !== null}
                loading={pending?.id === invitation.id && pending.action === 'accept'}
                onClick={() => run(invitation.id, 'accept')}
              >
                Join team
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
