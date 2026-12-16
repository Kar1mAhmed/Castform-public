import { handle, ok, parseJson, requireContext } from '@/server/http';
import { batchCallSchema } from '@/server/validation/call.schema';
import { placeBatchCalls } from '@/server/services/call.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

export const POST = handle(
  withEligibilityErrors(async (req) => {
    const { accountId } = await requireContext(req);
    const input = await parseJson(req, batchCallSchema);
    return ok(await placeBatchCalls(accountId, input));
  }),
);
