import { handle, ok, requireSession } from '@/server/http';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const GET = handle(async () => {
  const session = await requireSession();
  return ok({ invitations: await teamService.getUserInvitations(session.user.id) });
});
