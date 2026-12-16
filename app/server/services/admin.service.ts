import 'server-only';
import * as adminRepo from '@/server/db/repositories/admin.repository';
import * as billingRepo from '@/server/db/repositories/billing.repository';
import {
  findActiveSubscription,
  getStripe,
  getSubscriptionPeriodEnd,
  listActiveSubscriptions,
  unixToIso,
} from '@/server/integrations/stripe';
import { BadRequestError, NotFoundError } from '@/server/http/errors';
import { logger } from '@/server/logger';

/** All users with usage counters, enriched with their live Stripe subscription status. */
export async function getUsersOverview() {
  const [users, stats] = await Promise.all([adminRepo.listUsersWithStats(), adminRepo.getPlatformStats()]);

  const enhancedUsers = await Promise.all(
    users.map(async (user) => {
      if (!user.stripe_customer_id) return user;
      try {
        const subscription = await findActiveSubscription(user.stripe_customer_id);
        if (subscription) {
          return {
            ...user,
            subscription_status: subscription.status,
            subscription_end: unixToIso(getSubscriptionPeriodEnd(subscription)),
          };
        }
      } catch (error) {
        logger.error(`Error fetching Stripe data for user ${user.id}`, error);
      }
      return user;
    }),
  );

  return { users: enhancedUsers, stats };
}

/** Cancels every active or trialing Stripe subscription of a user and blocks calls. */
export async function cancelUserSubscription(userId: string) {
  const user = await billingRepo.findUserBilling(userId);
  if (!user) throw new NotFoundError('User not found');
  if (!user.stripe_customer_id) throw new BadRequestError('User does not have a Stripe customer ID');

  const active = await listActiveSubscriptions(user.stripe_customer_id, 10);
  if (active.length === 0) {
    throw new BadRequestError('No active or trialing subscriptions found for this user');
  }

  const stripe = getStripe();
  const cancelledSubscriptions: string[] = [];
  for (const subscription of active) {
    const cancelled = await stripe.subscriptions.cancel(subscription.id, { prorate: true });
    cancelledSubscriptions.push(cancelled.id);
  }

  await billingRepo.setUserSubscriptionState(userId, 'canceled', false);
  await billingRepo.markUserSubscriptionsCanceled(userId);

  logger.info('Admin cancelled subscriptions', { userId, cancelledSubscriptions });

  return {
    success: true as const,
    message: `Successfully cancelled subscription for ${user.name} (${user.email})`,
    cancelledSubscriptions,
    user: { id: userId, name: user.name, email: user.email },
  };
}
