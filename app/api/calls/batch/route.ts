import { handle, ok, parseJson, requireSession } from '@/server/http';
import { batchCallSchema } from '@/server/validation/call.schema';
import { placeBatchCalls } from '@/server/services/call.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

export const POST = handle(
  withEligibilityErrors(async (req) => {
    // NOTE: scoped to the signed-in user rather than the active (team) account.
    const session = await requireSession();
    const input = await parseJson(req, batchCallSchema);
    return ok(await placeBatchCalls(session.user.id, input));
  }),
);
