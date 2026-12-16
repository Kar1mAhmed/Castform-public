import { handle, ok, parseJson, requireContext, requireSession } from '@/server/http';
import { inviteMemberSchema } from '@/server/validation/team.schema';
import * as teamService from '@/server/services/team.service';

export const runtime = 'edge';

export const POST = handle(async (req) => {
  const session = await requireSession();
  const { email } = await parseJson(req, inviteMemberSchema);
  const { userId, accountId } = await requireContext(req);

  const invitation = await teamService.inviteMember({ userId, accountId, email: session.user.email }, email);
  return ok({ message: 'Invitation sent successfully', invitation });
});
