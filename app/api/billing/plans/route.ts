import { handle, ok, requireSession } from '@/server/http';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

export const GET = handle(async () => {
  await requireSession();
  return ok({ plans: billingService.getAllPlans() });
});
