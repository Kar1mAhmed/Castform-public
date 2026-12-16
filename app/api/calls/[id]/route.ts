import { handle, ok, requireContext } from '@/server/http';
import * as callService from '@/server/services/call.service';

export const runtime = 'edge';

export const GET = handle<{ id: string }>(async (req, { params }) => {
  const { accountId } = await requireContext(req);
  const { id } = await params;
  return ok(await callService.getCallDetails(accountId, id));
});
