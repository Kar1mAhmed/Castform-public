import { ok, parseJson } from '@/server/http';
import { handleAdmin } from '@/server/guards/admin';
import { adminCancelSubscriptionSchema } from '@/server/validation/billing.schema';
import * as adminService from '@/server/services/admin.service';

export const runtime = 'edge';

export const POST = handleAdmin(async (req) => {
  const { userId } = await parseJson(req, adminCancelSubscriptionSchema);
  return ok(await adminService.cancelUserSubscription(userId));
});
