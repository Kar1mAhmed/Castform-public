import 'server-only';
import Stripe from 'stripe';
import { getEnv } from '@/server/env';
import { BadRequestError } from '@/server/http/errors';

/**
 * Stripe API version used for outgoing API calls. Pinned to the version the
 * app was built against so response shapes don't change underneath us.
 */
const STRIPE_API_VERSION: string = '2024-06-20';

type StripeEnvKey = 'STRIPE_SECRET_KEY' | 'STRIPE_WEBHOOK_SECRET' | 'API_BASE_URL' | 'STRIPE_PRICE_ID';

/** Reads a Stripe-related setting from the Cloudflare env, falling back to process.env. */
function readSetting(key: StripeEnvKey): string | undefined {
  let value: string | undefined;
  try {
    value = (getEnv() as unknown as Record<string, string | undefined>)[key];
  } catch {
    value = undefined;
  }
  return value || process.env[key] || undefined;
}

function requireSetting(key: StripeEnvKey): string {
  const value = readSetting(key);
  if (!value) throw new Error(`${key} is not configured`);
  return value;
}

/** Creates a Stripe client that works on the edge runtime (fetch + SubtleCrypto). */
export function getStripe(): Stripe {
  return new Stripe(requireSetting('STRIPE_SECRET_KEY'), {
    apiVersion: STRIPE_API_VERSION as Stripe.LatestApiVersion,
    httpClient: Stripe.createFetchHttpClient(),
  });
}

/** True when the configured secret key is a Stripe test-mode key. */
export function isStripeTestMode(): boolean {
  return readSetting('STRIPE_SECRET_KEY')?.startsWith('sk_test_') ?? false;
}

/** Public base URL of the app, used for Checkout / Portal redirect URLs. */
export function getAppUrl(): string {
  return requireSetting('API_BASE_URL');
}

/** Legacy single-price id used for subscription retry checkouts. */
export function getLegacyPriceId(): string {
  return requireSetting('STRIPE_PRICE_ID');
}

/**
 * Verifies the `stripe-signature` header against the raw request body and
 * returns the parsed event. Throws `BadRequestError` when verification fails.
 */
export async function verifyStripeWebhook(rawBody: string, signature: string | null): Promise<Stripe.Event> {
  if (!signature) throw new BadRequestError('Missing stripe-signature header');
  const secret = requireSetting('STRIPE_WEBHOOK_SECRET');
  try {
    return await getStripe().webhooks.constructEventAsync(
      rawBody,
      signature,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    throw new BadRequestError('Webhook signature verification failed');
  }
}

/** Returns the id of an expandable Stripe field (string id or expanded object). */
export function stripeId(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === 'string' ? value : value.id;
}

/**
 * Subscription id an invoice belongs to. Handles both the legacy
 * `invoice.subscription` field and the 2025 "basil" `invoice.parent` shape,
 * since the payload version depends on the webhook endpoint configuration.
 */
export function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const fromParent = invoice.parent?.subscription_details?.subscription;
  if (fromParent) return stripeId(fromParent);
  const legacy = (invoice as unknown as { subscription?: string | { id: string } | null }).subscription;
  return stripeId(legacy);
}

/**
 * End of the current billing period of a subscription, as unix seconds.
 * Handles both the legacy top-level field and the per-item field (basil).
 */
export function getSubscriptionPeriodEnd(subscription: Stripe.Subscription): number | null {
  const legacy = (subscription as unknown as { current_period_end?: number }).current_period_end;
  if (typeof legacy === 'number') return legacy;
  return subscription.items?.data?.[0]?.current_period_end ?? null;
}

/** Converts a unix timestamp (seconds) to an ISO string, or null. */
export function unixToIso(seconds: number | null | undefined): string | null {
  return typeof seconds === 'number' ? new Date(seconds * 1000).toISOString() : null;
}

/** Returns the customer's first active or trialing subscription (from the latest `limit`). */
export async function findActiveSubscription(
  customerId: string,
  limit = 1,
): Promise<Stripe.Subscription | null> {
  const subscriptions = await getStripe().subscriptions.list({ customer: customerId, status: 'all', limit });
  return subscriptions.data.find((sub) => sub.status === 'active' || sub.status === 'trialing') ?? null;
}

/** All active or trialing subscriptions of a customer (from the latest `limit`). */
export async function listActiveSubscriptions(customerId: string, limit = 10): Promise<Stripe.Subscription[]> {
  const subscriptions = await getStripe().subscriptions.list({ customer: customerId, status: 'all', limit });
  return subscriptions.data.filter((sub) => sub.status === 'active' || sub.status === 'trialing');
}

/**
 * Creates, fills and finalizes a one-line usage invoice. If adding the line
 * or finalizing fails, the draft invoice is deleted so it can't be charged.
 */
export async function createUsageInvoice(params: {
  customerId: string;
  amountCents: number;
  description: string;
  lineDescription: string;
  metadata: Record<string, string>;
}): Promise<Stripe.Invoice> {
  const stripe = getStripe();
  const invoice = await stripe.invoices.create({
    customer: params.customerId,
    description: params.description,
    auto_advance: true,
    metadata: params.metadata,
  });
  if (!invoice.id) throw new Error('Stripe returned an invoice without an id');
  try {
    await stripe.invoiceItems.create({
      customer: params.customerId,
      invoice: invoice.id,
      amount: params.amountCents,
      currency: 'usd',
      description: params.lineDescription,
    });
    return await stripe.invoices.finalizeInvoice(invoice.id);
  } catch (error) {
    await stripe.invoices.del(invoice.id).catch(() => undefined);
    throw error;
  }
}

/** Message of a thrown Stripe (or other) error, safe to return to clients. */
export function stripeErrorMessage(error: unknown, fallback = 'Unknown Stripe error'): string {
  return error instanceof Error ? error.message : fallback;
}

export type { Stripe };
