import 'server-only';
import type Stripe from 'stripe';
import * as billingRepo from '@/server/db/repositories/billing.repository';
import {
  getPlanByProductId,
  getPlanFeatures,
  getPlanPriceId,
  getAllPlans as getPlanCatalogue,
  type PlanKey,
} from '@/server/config/plans';
import {
  createUsageInvoice,
  findActiveSubscription,
  getAppUrl,
  getLegacyPriceId,
  getStripe,
  isStripeTestMode,
  stripeErrorMessage,
} from '@/server/integrations/stripe';
import { AppError, BadRequestError, NotFoundError, UpstreamError } from '@/server/http/errors';
import { logger } from '@/server/logger';
import type {
  BillingDashboardData,
  MonthlyBillingResult,
  SetupSubscriptionResult,
  UserCallEligibility,
  UserPlanInfo,
  UserUsageStats,
} from './billing.types';

export type * from './billing.types';

/** Unbilled usage (in cents) at which calls are blocked and an invoice is raised. */
export const USAGE_THRESHOLD_CENTS = 2500; // $25.00

const formatDollars = (cents: number) => (cents / 100).toFixed(2);

/**
 * `calls.cost` holds the cost Vapi reports, in US dollars (the call history
 * UI and admin panel display it as dollars). Everything in billing works in
 * integer cents, so convert at this boundary.
 */
export function callCostToCents(dollars: number | null | undefined): number {
  return Math.round((dollars ?? 0) * 100);
}

function emptyPlanInfo(planName: string, subscriptionStatus: string): UserPlanInfo {
  return {
    planKey: null,
    planName,
    subscriptionStatus,
    features: [],
    supportLevel: 'none',
    techSupportHours: 0,
    trialDays: 0,
  };
}

// ------------------------------------------------------------ plans

export function getAllPlans() {
  return getPlanCatalogue();
}

/** The user's current plan, resolved from their live Stripe subscription. */
export async function getUserPlanInfo(userId: string): Promise<UserPlanInfo> {
  try {
    const user = await billingRepo.findUserBilling(userId);
    if (!user?.stripe_customer_id) return emptyPlanInfo('No Plan', 'inactive');

    const subscription = await findActiveSubscription(user.stripe_customer_id);
    if (!subscription) return emptyPlanInfo('No Active Plan', user.subscription_status);

    const product = subscription.items.data[0]?.price?.product;
    const productId = typeof product === 'string' ? product : product?.id;
    const planKey = productId ? getPlanByProductId(productId) : null;
    const plan = planKey ? getPlanFeatures(planKey) : null;
    if (!planKey || !plan) return emptyPlanInfo('Unknown Plan', subscription.status);

    return {
      planKey,
      planName: plan.name,
      subscriptionStatus: subscription.status,
      features: plan.features,
      supportLevel: plan.supportLevel,
      techSupportHours: plan.techSupportHours,
      trialDays: plan.trialDays,
    };
  } catch (error) {
    logger.error('Error getting user plan info', error);
    return emptyPlanInfo('Error', 'error');
  }
}

// ------------------------------------------------------------ usage

/** Whether the user may place a call right now (active subscription and under the usage threshold). */
export async function checkUserCallEligibility(userId: string): Promise<UserCallEligibility> {
  const base = { thresholdAmount: USAGE_THRESHOLD_CENTS };
  try {
    const user = await billingRepo.findUserBilling(userId);
    if (!user) {
      return { ...base, canMakeCall: false, reason: 'User not found', currentUsage: 0, subscriptionStatus: 'unknown' };
    }

    if (user.subscription_status !== 'active' || !user.can_make_calls) {
      return {
        ...base,
        canMakeCall: false,
        reason: `Subscription is ${user.subscription_status}. Please update your billing information.`,
        currentUsage: 0,
        subscriptionStatus: user.subscription_status,
      };
    }

    const currentUsage = callCostToCents(await billingRepo.getUnbilledUsageTotal(userId));
    // Only block calls once the user has already reached the threshold.
    if (currentUsage >= USAGE_THRESHOLD_CENTS) {
      return {
        ...base,
        canMakeCall: false,
        reason: `Usage limit exceeded. Current unbilled usage: $${formatDollars(currentUsage)}. Please pay your outstanding balance to continue making calls.`,
        currentUsage,
        subscriptionStatus: user.subscription_status,
      };
    }

    return { ...base, canMakeCall: true, currentUsage, subscriptionStatus: user.subscription_status };
  } catch (error) {
    logger.error('Error checking user call eligibility', error);
    return {
      ...base,
      canMakeCall: false,
      reason: 'Error checking account status. Please try again.',
      currentUsage: 0,
      subscriptionStatus: 'error',
    };
  }
}

/**
 * Invoices the user's unbilled usage.
 *
 * The calls are claimed (marked billed) atomically *before* Stripe is
 * called, and the invoice amount is the sum of exactly the claimed calls.
 * This prevents concurrent runs from charging the same calls twice and
 * stops calls that arrive mid-run from being marked billed without being
 * charged. If invoicing fails, the claimed calls are released again.
 */
async function chargeUnbilledUsage(params: {
  userId: string;
  customerId: string;
  invoiceType: 'usage' | 'monthly_usage';
}): Promise<{ invoiceId: string | null; amountCents: number } | null> {
  const { userId, customerId, invoiceType } = params;

  const claimed = await billingRepo.claimUnbilledCalls(userId);
  const amountCents = callCostToCents(claimed.reduce((sum, call) => sum + (call.cost ?? 0), 0));
  if (amountCents <= 0) return null;

  const isMonthly = invoiceType === 'monthly_usage';
  let invoice: Stripe.Invoice;
  try {
    invoice = await createUsageInvoice({
      customerId,
      amountCents,
      description: isMonthly
        ? `Monthly usage charges for voice calls: ${formatDollars(amountCents)}`
        : `Usage charges for calls totaling ${formatDollars(amountCents)}`,
      lineDescription: isMonthly ? 'Voice call usage charges' : 'Usage charges for voice calls',
      metadata: { user_id: userId, billing_type: invoiceType, amount_cents: amountCents.toString() },
    });
  } catch (error) {
    await billingRepo.releaseClaimedCalls(claimed.map((call) => call.id));
    throw error;
  }

  await billingRepo.upsertInvoice({
    id: invoice.id!,
    userId,
    type: invoiceType,
    amount: amountCents,
    status: 'open',
    hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
  });
  return { invoiceId: invoice.id ?? null, amountCents };
}

/**
 * Called after each finished call: raises a usage invoice once the user's
 * unbilled usage reaches the threshold.
 */
export async function checkAndChargeUsage(userId: string): Promise<void> {
  try {
    const user = await billingRepo.findUserBilling(userId);
    if (!user?.stripe_customer_id) {
      logger.warn('Usage billing skipped: user not found or has no Stripe customer', { userId });
      return;
    }
    if (user.subscription_status !== 'active' || !user.can_make_calls) {
      logger.debug('Usage billing skipped for inactive user', { userId });
      return;
    }

    const unbilled = callCostToCents(await billingRepo.getUnbilledUsageTotal(userId));
    if (unbilled < USAGE_THRESHOLD_CENTS) return;

    const charged = await chargeUnbilledUsage({
      userId,
      customerId: user.stripe_customer_id,
      invoiceType: 'usage',
    });
    if (charged) logger.info('Usage invoice created', { userId, ...charged });
  } catch (error) {
    logger.error(`Error processing usage billing for user ${userId}`, error);
    throw error;
  }
}

/** Invoices every active subscriber's unbilled usage, whatever the amount. */
export async function processMonthlyBilling(): Promise<MonthlyBillingResult[]> {
  const users = await billingRepo.listUsersWithUnbilledUsage();
  logger.info('Monthly usage billing started', { users: users.length });

  const results: MonthlyBillingResult[] = [];
  for (const user of users) {
    try {
      const charged = await chargeUnbilledUsage({
        userId: user.id,
        customerId: user.stripe_customer_id,
        invoiceType: 'monthly_usage',
      });
      results.push({
        userId: user.id,
        amount: charged?.amountCents ?? 0,
        invoiceId: charged?.invoiceId ?? undefined,
        status: 'success',
      });
    } catch (error) {
      logger.error(`Monthly billing failed for user ${user.id}`, error);
      results.push({
        userId: user.id,
        amount: callCostToCents(user.total_unbilled),
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
  return results;
}

export async function getUserUsageStats(userId: string): Promise<UserUsageStats> {
  const [unbilled, totalBilledDollars] = await Promise.all([
    billingRepo.getUnbilledUsageSummary(userId),
    billingRepo.getBilledUsageTotal(userId),
  ]);
  const totalUnbilledCost = callCostToCents(unbilled?.total_cost);
  return {
    totalUnbilledCost,
    totalBilledCost: callCostToCents(totalBilledDollars),
    callCount: unbilled?.call_count ?? 0,
    thresholdAmount: USAGE_THRESHOLD_CENTS,
    percentageToThreshold: Math.min((totalUnbilledCost / USAGE_THRESHOLD_CENTS) * 100, 100),
  };
}

export async function blockUserForFailedPayment(userId: string): Promise<void> {
  await billingRepo.setUserSubscriptionState(userId, 'past_due', false);
  logger.info('User blocked due to failed payment', { userId });
}

export async function unblockUserAfterPayment(userId: string): Promise<void> {
  await billingRepo.setUserSubscriptionState(userId, 'active', true);
  logger.info('User unblocked after successful payment', { userId });
}

// -------------------------------------------------------- dashboard

export async function getBillingDashboardData(userId: string): Promise<BillingDashboardData> {
  const user = await billingRepo.findUserBilling(userId);
  if (!user) throw new NotFoundError('User not found');

  const [unbilled, totalBilledDollars, totalCallCount, totalSuccessfulCalls, recentCalls, subscription, recentInvoices] =
    await Promise.all([
      billingRepo.getUnbilledUsageSummary(userId),
      billingRepo.getBilledUsageTotal(userId),
      billingRepo.countCalls(userId),
      billingRepo.countSuccessfulCalls(userId),
      billingRepo.listRecentCalls(userId, 10),
      billingRepo.findLatestActiveSubscription(userId),
      billingRepo.listRecentInvoices(userId, 5),
    ]);

  const totalUnbilledCost = callCostToCents(unbilled?.total_cost);
  const hasExceededUsageLimit = totalUnbilledCost >= USAGE_THRESHOLD_CENTS;
  const hasUnpaidInvoices = recentInvoices.some((inv) => inv.status === 'open' || inv.status === 'past_due');
  const needsPaymentRetry =
    user.subscription_status === 'past_due' ||
    user.subscription_status === 'canceled' ||
    hasExceededUsageLimit ||
    hasUnpaidInvoices;

  return {
    subscriptionStatus: user.subscription_status,
    canMakeCall: Boolean(user.can_make_calls),
    stripeCustomerId: user.stripe_customer_id,

    totalUnbilledCost,
    totalBilledCost: callCostToCents(totalBilledDollars),
    unbilledCallCount: unbilled?.call_count || 0,
    totalCallCount,
    thresholdAmount: USAGE_THRESHOLD_CENTS,
    percentageToThreshold: Math.min((totalUnbilledCost / USAGE_THRESHOLD_CENTS) * 100, 100),
    remainingUsage: Math.max(USAGE_THRESHOLD_CENTS - totalUnbilledCost, 0),
    unbilledTotalMinutes: Math.floor((unbilled?.total_duration || 0) / 60),
    unbilledSuccessfulCalls: unbilled?.successful_calls || 0,
    unbilledFailedCalls: unbilled?.failed_calls || 0,
    totalSuccessfulCalls,

    hasExceededUsageLimit,
    hasUnpaidInvoices,
    needsPaymentRetry,

    recentCalls,
    currentPeriodEnd: subscription?.current_period_end || null,
    subscriptionId: subscription?.id || null,
    recentInvoices,
  };
}

// ------------------------------------------------- Stripe sessions

/** Stripe Customer Portal session for managing the subscription. */
export async function createBillingPortalSession(userId: string): Promise<{ url: string }> {
  const user = await billingRepo.findUserBilling(userId);
  if (!user?.stripe_customer_id) throw new NotFoundError('No subscription found');

  const portal = await getStripe().billingPortal.sessions.create({
    customer: user.stripe_customer_id,
    return_url: `${getAppUrl()}/billing`,
  });
  if (!portal.url) throw new UpstreamError('Error creating portal session');
  return { url: portal.url };
}

/** Checkout session to pay outstanding usage, or to restart the subscription. */
export async function createPaymentRetrySession(userId: string): Promise<{ url: string }> {
  const user = await billingRepo.findUserBilling(userId);
  if (!user?.stripe_customer_id) throw new BadRequestError('User does not have a Stripe customer ID');

  const stripe = getStripe();
  const appUrl = getAppUrl();
  const unbilled = callCostToCents(await billingRepo.getUnbilledUsageTotal(userId));

  const session =
    unbilled > 0
      ? await stripe.checkout.sessions.create({
          customer: user.stripe_customer_id,
          payment_method_types: ['card'],
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: {
                  name: 'Outstanding Usage Charges',
                  description: `Voice call usage charges totaling $${formatDollars(unbilled)}`,
                },
                unit_amount: unbilled,
              },
              quantity: 1,
            },
          ],
          mode: 'payment',
          success_url: `${appUrl}/billing?payment_success=true`,
          cancel_url: `${appUrl}/billing?payment_canceled=true`,
          // billed_through lets the webhook mark exactly the paid calls as billed.
          metadata: { user_id: userId, payment_type: 'usage_retry', billed_through: new Date().toISOString() },
        })
      : await stripe.checkout.sessions.create({
          customer: user.stripe_customer_id,
          payment_method_types: ['card'],
          line_items: [{ price: getLegacyPriceId(), quantity: 1 }],
          mode: 'subscription',
          success_url: `${appUrl}/billing?subscription_success=true`,
          cancel_url: `${appUrl}/billing?payment_canceled=true`,
          metadata: { user_id: userId, payment_type: 'subscription_retry' },
        });

  if (!session.url) throw new UpstreamError('Error creating checkout session');
  return { url: session.url };
}

export interface BillingUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

/** Returns the user's Stripe customer id, creating the customer on first use. */
async function ensureStripeCustomer(
  user: BillingUser,
  existingCustomerId: string | null,
  extra: { name?: string; metadata?: Record<string, string> } = {},
): Promise<string> {
  if (existingCustomerId) return existingCustomerId;
  const customer = await getStripe().customers.create({
    email: user.email ?? undefined,
    name: extra.name ?? user.name ?? undefined,
    metadata: { userId: user.id, ...extra.metadata },
  });
  await billingRepo.setStripeCustomerId(user.id, customer.id);
  return customer.id;
}

/** Hosted Stripe Checkout for a plan subscription. */
export async function createSubscriptionCheckout(
  user: BillingUser,
  input: { planKey: PlanKey; priceId?: string },
): Promise<{ url: string }> {
  const plan = getPlanFeatures(input.planKey);
  if (!plan) throw new BadRequestError('Invalid plan');

  // Always charge the plan's configured price: the client-sent priceId is
  // only kept for API compatibility and must not decide what is billed.
  const priceId = getPlanPriceId(input.planKey);
  if (input.priceId && input.priceId !== priceId) {
    logger.warn('Ignoring client-supplied priceId that does not match the plan', { planKey: input.planKey });
  }

  const row = await billingRepo.findUserBilling(user.id);
  // First-time users (never had a Stripe customer) get a trial.
  const isFirstTimeUser = !row?.stripe_customer_id || !row?.subscription_status;
  const customerId = await ensureStripeCustomer(user, row?.stripe_customer_id ?? null);

  const appUrl = getAppUrl();
  const params: Stripe.Checkout.SessionCreateParams = {
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: `${appUrl}/billing?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/billing`,
    metadata: { userId: user.id, planKey: input.planKey },
  };
  // 30-day trial for first-time users, regardless of plan.
  if (isFirstTimeUser) params.subscription_data = { trial_period_days: 30 };

  const session = await getStripe().checkout.sessions.create(params);
  if (!session.url) throw new UpstreamError('Error creating checkout session');
  return { url: session.url };
}

/** In-app subscription setup with a card collected by Stripe Elements. */
export async function setupSubscription(
  user: BillingUser,
  input: { planKey: PlanKey; cardholderName: string; paymentMethodId: string },
): Promise<SetupSubscriptionResult> {
  const { planKey, cardholderName, paymentMethodId } = input;
  const stripe = getStripe();

  const row = await billingRepo.findUserBilling(user.id);
  if (!row) throw new NotFoundError('User not found');

  const plan = getPlanFeatures(planKey);
  if (!plan) throw new BadRequestError('Invalid plan selected');
  const priceId = getPlanPriceId(planKey);
  if (!priceId) throw new BadRequestError('Plan pricing not configured');

  let customerId: string;
  try {
    customerId = await ensureStripeCustomer(user, row.stripe_customer_id, {
      name: user.name || cardholderName,
      metadata: { planKey },
    });
  } catch (error) {
    logger.error('Failed to create Stripe customer', error);
    throw new UpstreamError('Failed to create customer account', stripeErrorMessage(error));
  }

  // `pm_card_visa` is Stripe's test card: in test mode, skip attaching it
  // and let the subscription collect payment instead. Never honour this
  // shortcut with live keys, or a trial could start without any card.
  const isTestCard = paymentMethodId === 'pm_card_visa' && isStripeTestMode();
  if (!isTestCard) {
    try {
      await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
    } catch (error) {
      logger.error('Failed to attach payment method', error);
      throw new UpstreamError('Failed to setup payment method', stripeErrorMessage(error));
    }
    try {
      await stripe.customers.update(customerId, {
        invoice_settings: { default_payment_method: paymentMethodId },
      });
    } catch (error) {
      logger.error('Failed to set default payment method', error);
      throw new UpstreamError('Failed to set default payment method', stripeErrorMessage(error));
    }
  }

  const isFirstTimeUser = !row.subscription_status || row.subscription_status === 'inactive';
  const willGetTrial = isFirstTimeUser && plan.trialDays > 0;

  const params: Stripe.SubscriptionCreateParams = {
    customer: customerId,
    items: [{ price: priceId }],
    payment_settings: {
      payment_method_types: ['card'],
      save_default_payment_method: 'on_subscription',
    },
    expand: ['latest_invoice.payment_intent'],
    metadata: { userId: user.id, planKey },
  };
  if (willGetTrial) params.trial_period_days = plan.trialDays;

  let subscription: Stripe.Subscription;
  try {
    subscription = await stripe.subscriptions.create(params);
  } catch (error) {
    logger.error('Failed to create Stripe subscription', error);
    throw new UpstreamError('Failed to create subscription', stripeErrorMessage(error));
  }
  logger.info('Stripe subscription created', { userId: user.id, subscriptionId: subscription.id, status: subscription.status });

  // Only unlock the account when Stripe says the subscription is usable.
  // An `incomplete` subscription means the first payment failed or needs
  // customer action. Cancel it so it cannot linger, and leave the user's
  // status untouched so they can retry (and keep trial eligibility).
  if (subscription.status !== 'active' && subscription.status !== 'trialing') {
    try {
      await stripe.subscriptions.cancel(subscription.id);
    } catch (error) {
      logger.warn('Failed to cancel incomplete subscription', { subscriptionId: subscription.id, error });
    }
    throw new AppError('Payment could not be completed. Please check your card details and try again.', 402, 'payment_required', {
      subscriptionId: subscription.id,
      status: subscription.status,
    });
  }

  const update = await billingRepo.setUserSubscriptionState(user.id, 'active', true, { touchUpdatedAt: true });
  if (!update.success) {
    throw new UpstreamError('Subscription created but failed to update user status', 'Database update failed');
  }

  return {
    success: true,
    subscriptionId: subscription.id,
    customerId,
    planKey,
    trialDays: willGetTrial ? plan.trialDays : 0,
    message: willGetTrial
      ? `Successfully started ${plan.name} with ${plan.trialDays}-day trial`
      : `Successfully subscribed to ${plan.name}`,
  };
}
