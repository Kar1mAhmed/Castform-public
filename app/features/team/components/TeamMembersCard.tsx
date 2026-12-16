import { Calendar, Clock, Mail, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, StatusPill } from '@/features/shared/ui';
import type { TeamMember } from '../api';
import { formatTeamDate, getJoinedDate, isPendingInvitation } from '../lib/members';

function MemberStatus({ status }: { status: string }) {
  if (status === 'active') return <StatusPill tone="success">Active</StatusPill>;
  if (status === 'pending') return <StatusPill tone="warning">Pending</StatusPill>;
  return <StatusPill>{status}</StatusPill>;
}

interface TeamMembersCardProps {
  members: TeamMember[];
  onRemove: (member: TeamMember) => void;
}

export function TeamMembersCard({ members, onRemove }: TeamMembersCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Users className="h-5 w-5" aria-hidden="true" />
          Team Members ({members.length})
        </CardTitle>
        <CardDescription>People who have access to your account</CardDescription>
      </CardHeader>
      <CardContent>
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            size="compact"
            title="No team members yet"
            description="Send an invitation to get started!"
          />
        ) : (
          <ul className="space-y-3">
            {members.map((member) => {
              const joined = getJoinedDate(member);
              return (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium">{member.member_email}</p>
                      {isPendingInvitation(member) && (
                        <StatusPill tone="info">
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          Not signed up yet
                        </StatusPill>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <MemberStatus status={member.status} />
                      <span>
                        <Calendar className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        Invited {formatTeamDate(member.invited_at)}
                      </span>
                      {joined && (
                        <span>
                          <Clock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          Joined {formatTeamDate(joined)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onRemove(member)}
                    className="flex-shrink-0 text-red-600 hover:text-red-700"
                    aria-label={`Remove ${member.member_email}`}
                    title="Remove member"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
