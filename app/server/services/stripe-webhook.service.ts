import 'server-only';
import type Stripe from 'stripe';
import * as billingRepo from '@/server/db/repositories/billing.repository';
import {
  getInvoiceSubscriptionId,
  getSubscriptionPeriodEnd,
  stripeId,
  unixToIso,
} from '@/server/integrations/stripe';
import { logger } from '@/server/logger';
import { callCostToCents } from './billing.service';

/**
 * Applies a verified Stripe event to our database. Unknown event types are
 * ignored. Throws on database failures so Stripe retries the delivery.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed':
      return onCheckoutSessionCompleted(event.data.object);
    case 'invoice.payment_succeeded':
      return onInvoicePaymentSucceeded(event.data.object);
    case 'invoice.payment_failed':
      return onInvoicePaymentFailed(event.data.object);
    case 'customer.subscription.updated':
      return onSubscriptionUpdated(event.data.object);
    case 'customer.subscription.deleted':
      return onSubscriptionDeleted(event.data.object);
    default:
      logger.debug(`Unhandled Stripe event type: ${event.type}`);
  }
}

async function userIdForCustomer(customer: string | { id: string } | null): Promise<string | null> {
  const customerId = stripeId(customer);
  if (!customerId) return null;
  const userId = await billingRepo.findUserIdByCustomerId(customerId);
  if (!userId) logger.warn('Stripe webhook: no user for customer', { customerId });
  return userId;
}

async function onCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  if (session.mode === 'payment' && session.metadata?.payment_type === 'usage_retry') {
    return onUsageRetryPaid(session);
  }

  const customerId = stripeId(session.customer);
  const subscriptionId = stripeId(session.subscription);
  if (!customerId || !subscriptionId) {
    logger.warn('Checkout session without customer or subscription', { sessionId: session.id });
    return;
  }

  const userId = await userIdForCustomer(customerId);
  if (!userId) return;

  await billingRepo.setUserSubscriptionState(userId, 'active', true);
  logger.info('Subscription activated', { userId, subscriptionId });
}

/**
 * A one-off checkout for outstanding usage was paid: mark the covered calls
 * as billed so they are not invoiced again, and record the payment.
 */
async function onUsageRetryPaid(session: Stripe.Checkout.Session) {
  if (session.payment_status !== 'paid') return;

  const userId = await userIdForCustomer(session.customer);
  if (!userId) return;
  // Trust the customer mapping, not metadata alone.
  if (session.metadata?.user_id && session.metadata.user_id !== userId) {
    logger.warn('Usage retry checkout: metadata user does not match customer', { sessionId: session.id });
    return;
  }

  const throughIso = session.metadata?.billed_through || unixToIso(session.created) || new Date().toISOString();
  const calls = await billingRepo.markCallsBilledThrough(userId, throughIso);
  const coveredCents = callCostToCents(calls.reduce((sum, call) => sum + (call.cost ?? 0), 0));
  const paidCents = session.amount_total ?? 0;
  if (coveredCents !== paidCents) {
    logger.warn('Usage retry payment does not match covered calls', { userId, paidCents, coveredCents });
  }

  await billingRepo.upsertInvoice({
    id: session.id,
    userId,
    type: 'usage',
    amount: paidCents,
    status: 'paid',
    hostedInvoiceUrl: null,
  });
  logger.info('Outstanding usage paid', { userId, sessionId: session.id, calls: calls.length });
}

async function onInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const userId = await userIdForCustomer(invoice.customer);
  if (!userId || !invoice.id) return;

  const subscriptionId = getInvoiceSubscriptionId(invoice);
  if (subscriptionId) {
    await billingRepo.upsertSubscription(subscriptionId, userId, 'active', unixToIso(invoice.period_end));
  }

  await billingRepo.upsertInvoice({
    id: invoice.id,
    userId,
    type: subscriptionId ? 'subscription' : 'usage',
    amount: invoice.amount_paid,
    status: 'paid',
    hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
  });

  await billingRepo.setUserSubscriptionState(userId, 'active', true);
  logger.info('Invoice paid', { userId, invoiceId: invoice.id });
}

async function onInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const userId = await userIdForCustomer(invoice.customer);
  if (!userId || !invoice.id) return;

  const subscriptionId = getInvoiceSubscriptionId(invoice);
  await billingRepo.upsertInvoice({
    id: invoice.id,
    userId,
    type: subscriptionId ? 'subscription' : 'usage',
    amount: invoice.amount_due,
    status: 'open',
    hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
  });

  await billingRepo.setUserSubscriptionState(userId, 'past_due', false);
  logger.info('Invoice payment failed; calls blocked', { userId, invoiceId: invoice.id });
}

async function onSubscriptionUpdated(subscription: Stripe.Subscription) {
  const userId = await userIdForCustomer(subscription.customer);
  if (!userId) return;

  await billingRepo.upsertSubscription(
    subscription.id,
    userId,
    subscription.status,
    unixToIso(getSubscriptionPeriodEnd(subscription)),
  );

  // users.subscription_status uses 'active' for any usable subscription:
  // middleware and call eligibility check for exactly 'active', so a
  // trialing subscription must map to it or trial users get locked out.
  const usable = subscription.status === 'active' || subscription.status === 'trialing';
  await billingRepo.setUserSubscriptionState(userId, usable ? 'active' : subscription.status, usable);
  logger.info('Subscription updated', { userId, status: subscription.status });
}

async function onSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = await userIdForCustomer(subscription.customer);
  if (!userId) return;

  await billingRepo.markSubscriptionCanceled(subscription.id);
  await billingRepo.setUserSubscriptionState(userId, 'canceled', false);
  logger.info('Subscription canceled', { userId, subscriptionId: subscription.id });
}
