import { handle, ok, parseJson, requireSession } from '@/server/http';
import { setupSubscriptionSchema } from '@/server/validation/billing.schema';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

/** Creates a subscription in-app from a Stripe Elements payment method. */
export const POST = handle(async (req) => {
  const session = await requireSession();
  const input = await parseJson(req, setupSubscriptionSchema);
  return ok(await billingService.setupSubscription(session.user, input));
});
