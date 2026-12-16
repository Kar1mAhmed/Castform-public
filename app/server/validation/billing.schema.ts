import { z } from 'zod';
import { PLAN_KEYS } from '@/server/config/plans';

/** POST /api/billing/subscribe */
export const subscribeSchema = z.object({
  planKey: z.enum(PLAN_KEYS),
  /** Ignored: the price is derived from planKey on the server. */
  priceId: z.string().optional(),
});
export type SubscribeInput = z.infer<typeof subscribeSchema>;

/** POST /api/billing/setup-subscription */
export const setupSubscriptionSchema = z.object({
  planKey: z.enum(PLAN_KEYS),
  cardholderName: z.string().min(1, 'Cardholder name is required'),
  paymentMethodId: z.string().min(1, 'Payment method is required'),
});
export type SetupSubscriptionInput = z.infer<typeof setupSubscriptionSchema>;

/** POST /api/admin/cancel-subscription */
export const adminCancelSubscriptionSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
});
export type AdminCancelSubscriptionInput = z.infer<typeof adminCancelSubscriptionSchema>;
