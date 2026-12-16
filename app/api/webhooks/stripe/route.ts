import { NextResponse } from 'next/server';
import { handle } from '@/server/http';
import { verifyStripeWebhook } from '@/server/integrations/stripe';
import { handleStripeEvent } from '@/server/services/stripe-webhook.service';

export const runtime = 'edge';

/**
 * Stripe webhook endpoint. The signature is verified against the raw body
 * before anything is processed; a 400 tells Stripe not to retry, any other
 * failure returns 500 so Stripe retries the delivery.
 */
export const POST = handle(async (req) => {
  const rawBody = await req.text();
  const event = await verifyStripeWebhook(rawBody, req.headers.get('stripe-signature'));
  await handleStripeEvent(event);
  return new NextResponse('Webhook handled successfully', { status: 200 });
});
