import { handle, ok, requireSession } from '@/server/http';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

export const GET = handle(async () => {
  const session = await requireSession();
  return ok(await billingService.getUserPlanInfo(session.user.id));
});
