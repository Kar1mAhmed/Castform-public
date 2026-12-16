import { handle, ok, parseJson, requireContext, requireSession } from '@/server/http';
import { connectPhoneNumberSchema, updatePhoneNumberSchema } from '@/server/validation/phone-number.schema';
import * as phoneNumberService from '@/server/services/phone-number.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

export const GET = handle(async (req) => {
  const { accountId } = await requireContext(req);
  return ok(await phoneNumberService.getPhoneNumber(accountId));
});

export const POST = handle(
  withEligibilityErrors(async (req) => {
    const { accountId } = await requireContext(req);
    const input = await parseJson(req, connectPhoneNumberSchema);
    return ok(await phoneNumberService.connectPhoneNumber(accountId, input));
  }),
);

export const PATCH = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const { inbound_agent_id } = await parseJson(req, updatePhoneNumberSchema);
  return ok(await phoneNumberService.setInboundAgent(accountId, inbound_agent_id));
});

export const DELETE = handle(async () => {
  // NOTE: scoped to the signed-in user, not the active (team) account.
  const session = await requireSession();
  return ok(await phoneNumberService.disconnectPhoneNumber(session.user.id));
});
