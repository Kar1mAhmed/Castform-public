import { handle, NotFoundError, ok, parseJson, requireSession } from '@/server/http';
import { removeMemberSchema } from '@/server/validation/team.schema';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const DELETE = handle(async (req) => {
  const session = await requireSession();
  const { memberId } = await parseJson(req, removeMemberSchema);

  if (!(await teamService.removeTeamMember(session.user.id, memberId))) {
    throw new NotFoundError('Team member not found');
  }
  return ok({ message: 'Team member removed successfully' });
});
