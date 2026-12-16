import { handle, ok, parseJson, parseQuery, requireContext } from '@/server/http';
import { createCallSchema, listCallsQuerySchema } from '@/server/validation/call.schema';
import * as callService from '@/server/services/call.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

export const POST = handle(
  withEligibilityErrors(async (req) => {
    const { accountId } = await requireContext(req);
    const input = await parseJson(req, createCallSchema);
    return ok(await callService.placeCall(accountId, input));
  }),
);

export const GET = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const query = parseQuery(req, listCallsQuerySchema);
  return ok(await callService.listCalls(accountId, query));
});
