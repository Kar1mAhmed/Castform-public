// app/api/billing/subscribe/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRequestContext } from '@cloudflare/next-on-pages';
import Stripe from 'stripe';
import { z } from 'zod';
import { STRIPE_PRODUCT_IDS, getPlanFeatures } from '@/lib/plans';

export const runtime = 'edge';

const subscribeSchema = z.object({
  planKey: z.enum(['essential', 'assisted', 'customized', 'enterprise']),
  priceId: z.string().min(1, 'Price ID is required')
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const userId = session.user.id;

  try {
    const body = await req.json();
    const parsedBody = subscribeSchema.safeParse(body);
    
    if (!parsedBody.success) {
      return NextResponse.json({ error: 'Invalid plan selection' }, { status: 400 });
    }

    const { planKey, priceId } = parsedBody.data;

    // Validate that the plan exists
    const planFeatures = getPlanFeatures(planKey);
    if (!planFeatures) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    // Access the D1 database and environment variables from the Cloudflare context
    const context = getRequestContext();
    const db: D1Database = context.env.CASTFORM_DB;

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;
    const appUrl = process.env.API_BASE_URL!;

  // Initialize Stripe
  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: '2024-06-20' as any,
  });

  // Check if the user already has a Stripe customer ID
  const userResult = await db.prepare('SELECT stripe_customer_id, subscription_status FROM users WHERE id = ?').bind(userId).first<{ stripe_customer_id: string | null; subscription_status: string | null }>();
  
  // Check if user has ever had a subscription (first-time users get trial)
  const isFirstTimeUser = !userResult?.stripe_customer_id || !userResult?.subscription_status;

  let customerId = userResult?.stripe_customer_id;

  // If not, create a new Stripe customer
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: session.user.email!,
      name: session.user.name!,
      metadata: {
        userId: userId,
      },
    });
    customerId = customer.id;

    // Save the new customer ID to the user's record
    await db.prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?').bind(customerId, userId).run();
  }

    // Create a Stripe Checkout session
    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${appUrl}/billing?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/billing`,
      metadata: {
        userId: userId,
        planKey: planKey,
      },
    };

    // Add 30-day trial period for first-time users, regardless of plan
    if (isFirstTimeUser) {
      sessionConfig.subscription_data = {
        trial_period_days: 30,
      };
    }

    const checkoutSession = await stripe.checkout.sessions.create(sessionConfig);

    if (!checkoutSession.url) {
      return new NextResponse('Error creating checkout session', { status: 500 });
    }

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error('Error creating subscription:', error);
    return NextResponse.json({ error: 'Failed to create subscription' }, { status: 500 });
  }
}
