import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRequestContext } from '@cloudflare/next-on-pages';
import Stripe from 'stripe';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const context = getRequestContext();
    const db = context.env.CASTFORM_DB;

    console.log('🔧 Manual subscription fix for user:', userId);

    // Get user's Stripe customer ID
    const user = await db.prepare(`
      SELECT stripe_customer_id, subscription_status, can_make_calls
      FROM users 
      WHERE id = ?
    `).bind(userId).first<{
      stripe_customer_id: string | null;
      subscription_status: string;
      can_make_calls: number;
    }>();

    if (!user?.stripe_customer_id) {
      return NextResponse.json({ error: 'No Stripe customer ID found' }, { status: 400 });
    }

    console.log('💳 Checking Stripe for customer:', user.stripe_customer_id);

    // Initialize Stripe
    const stripeSecretKey = context.env.STRIPE_SECRET_KEY;
    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2024-06-20' as any,
    });

    // Get active subscriptions from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripe_customer_id,
      status: 'active',
      limit: 10
    });

    console.log('📊 Found', subscriptions.data.length, 'active subscriptions in Stripe');

    if (subscriptions.data.length === 0) {
      // Check for trialing subscriptions too
      const trialSubscriptions = await stripe.subscriptions.list({
        customer: user.stripe_customer_id,
        status: 'trialing',
        limit: 10
      });

      console.log('🎁 Found', trialSubscriptions.data.length, 'trialing subscriptions');

      if (trialSubscriptions.data.length === 0) {
        return NextResponse.json({ 
          error: 'No active or trialing subscriptions found in Stripe',
          stripeCustomerId: user.stripe_customer_id,
          currentStatus: user.subscription_status
        }, { status: 400 });
      }

      subscriptions.data = trialSubscriptions.data;
    }

    const activeSubscription = subscriptions.data[0];
    console.log('✅ Found active subscription:', activeSubscription.id, 'Status:', activeSubscription.status);

    // Update user subscription status in database
    await db.prepare(`
      UPDATE users 
      SET subscription_status = ?, can_make_calls = 1, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(activeSubscription.status, userId).run();

    // Insert/update subscription record
    await db.prepare(`
      INSERT OR REPLACE INTO subscriptions (id, user_id, status, current_period_end, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).bind(
      activeSubscription.id,
      userId,
      activeSubscription.status,
      new Date((activeSubscription as any).current_period_end * 1000).toISOString()
    ).run();

    console.log('🎉 Subscription manually activated for user:', userId);

    return NextResponse.json({
      success: true,
      message: 'Subscription manually activated',
      subscriptionId: activeSubscription.id,
      status: activeSubscription.status,
      customerId: user.stripe_customer_id,
      previousStatus: user.subscription_status,
      newStatus: activeSubscription.status
    });

  } catch (error) {
    console.error('🚨 Manual subscription fix error:', error);
    return NextResponse.json({ 
      error: 'Fix failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
} 