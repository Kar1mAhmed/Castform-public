import { handle, NotFoundError, ok, parseJson, requireSession } from '@/server/http';
import { invitationIdSchema } from '@/server/validation/team.schema';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const DELETE = handle(async (req) => {
  const session = await requireSession();
  const { invitationId } = await parseJson(req, invitationIdSchema);

  if (!(await teamService.refuseTeamInvitation(invitationId, session.user.id))) {
    throw new NotFoundError('Invitation not found');
  }
  return ok({ message: 'Invitation refused successfully' });
});
