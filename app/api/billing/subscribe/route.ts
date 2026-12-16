import { handle, ok, parseJson, requireSession } from '@/server/http';
import { subscribeSchema } from '@/server/validation/billing.schema';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

/** Starts a hosted Stripe Checkout for a plan; returns `{ url }`. */
export const POST = handle(async (req) => {
  const session = await requireSession();
  const input = await parseJson(req, subscribeSchema);
  return ok(await billingService.createSubscriptionCheckout(session.user, input));
});
