import { handle, ok, requireSession, UnauthorizedError } from '@/server/http';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const GET = handle(async () => {
  const session = await requireSession();
  if (!session.user.email) throw new UnauthorizedError();

  const invitations = await teamService.getPendingInvitationsByEmail(session.user.email);
  return ok({
    success: true,
    pendingInvitations: invitations.map((invitation) => ({
      id: invitation.id,
      owner_name: invitation.owner_name,
      owner_email: invitation.owner_email,
      invited_at: invitation.invited_at,
      expires_at: invitation.expires_at,
    })),
  });
});
