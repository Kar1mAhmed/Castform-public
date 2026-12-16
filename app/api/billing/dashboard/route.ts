import { handle, ok, requireContext } from '@/server/http';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

/** Billing overview for the active account (personal or team owner). */
export const GET = handle(async (req) => {
  const { accountId } = await requireContext(req);
  return ok(await billingService.getBillingDashboardData(accountId));
});
