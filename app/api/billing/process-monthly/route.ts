import { ok } from '@/server/http';
import { handleAdmin } from '@/server/guards/admin';
import * as billingService from '@/server/services/billing.service';

export const runtime = 'edge';

/**
 * Invoices all unbilled usage for active subscribers (monthly job).
 * Requires admin Basic auth (ADMIN_USERNAME / ADMIN_PASSWORD).
 */
export const POST = handleAdmin(async () => {
  const results = await billingService.processMonthlyBilling();
  return ok({
    success: true,
    message: 'Monthly billing process completed',
    processedUsers: results.length,
    results,
  });
});
