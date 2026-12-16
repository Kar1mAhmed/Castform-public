import { handle, ok } from '@/server/http';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

/** Invoices all unbilled usage for active subscribers (monthly job). */
export const POST = handle(async () => {
  const results = await billingService.processMonthlyBilling();
  return ok({
    success: true,
    message: 'Monthly billing process completed',
    processedUsers: results.length,
    results,
  });
});
