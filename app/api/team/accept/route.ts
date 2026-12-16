import { handle, ok, parseJson, requireSession, UnauthorizedError } from '@/server/http';
import { invitationIdSchema } from '@/server/validation/team.schema';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const POST = handle(async (req) => {
  const session = await requireSession();
  const email = session.user.email;
  if (!email) throw new UnauthorizedError();

  const { invitationId } = await parseJson(req, invitationIdSchema);
  const { ownerId } = await teamService.acceptInvitation(invitationId, { id: session.user.id, email });

  return ok({ success: true, ownerId, message: 'Invitation accepted successfully' });
});
