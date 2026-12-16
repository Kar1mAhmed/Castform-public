import { handle, ok, requireSession } from '@/server/http';
import * as callService from '@/server/services/call.service';

export const runtime = 'edge';

export const GET = handle<{ id: string }>(async (_req, { params }) => {
  // NOTE: scoped to the signed-in user rather than the active (team) account.
  const session = await requireSession();
  const { id } = await params;
  return ok(await callService.getCallDetails(session.user.id, id));
});
