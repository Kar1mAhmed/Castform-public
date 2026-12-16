import { handle, ok, requireSession } from '@/server/http';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

export const POST = handle(async () => {
  const session = await requireSession();
  return ok(await billingService.createPaymentRetrySession(session.user.id));
});
