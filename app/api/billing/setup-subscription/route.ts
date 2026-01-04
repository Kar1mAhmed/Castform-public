import { getRequestContext } from '@cloudflare/next-on-pages';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserById } from '@/lib/user';
import Stripe from 'stripe';
import { z } from 'zod';
import { STRIPE_PRICE_IDS, getPlanFeatures } from '@/lib/plans';

export const runtime = 'edge';

const setupSubscriptionSchema = z.object({
  planKey: z.enum(['essential', 'assisted', 'customized', 'enterprise']),
  cardholderName: z.string().min(1, 'Cardholder name is required'),
  paymentMethodId: z.string().min(1, 'Payment method is required')
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      console.log('❌ No session found for subscription setup');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { env } = getRequestContext();
    const body = await req.json();
    const { planKey, cardholderName, paymentMethodId } = setupSubscriptionSchema.parse(body);
    
    console.log('📋 Subscription setup request:', {
      userId: session.user.id,
      userEmail: session.user.email,
      requestBody: { planKey, cardholderName, paymentMethodId: 'HIDDEN' }
    });

    console.log('🚀 Setting up subscription for user:', session.user.id, 'Plan:', planKey);

    // Initialize Stripe
    const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2024-06-20' as any,
    });

    // Get user details
    const user = await getUserById(session.user.id);
    if (!user) {
      console.log('❌ User not found in database:', session.user.id);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    console.log('👤 User details:', {
      id: user.id,
      email: user.email,
      subscriptionStatus: user.subscription_status,
      canMakeCalls: user.can_make_calls,
      stripeCustomerId: user.stripe_customer_id
    });

    // Validate plan
    const planFeatures = getPlanFeatures(planKey);
    if (!planFeatures) {
      console.log('❌ Invalid plan key:', planKey);
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 });
    }

    const priceId = STRIPE_PRICE_IDS[planKey as keyof typeof STRIPE_PRICE_IDS];
    if (!priceId) {
      console.log('❌ Price ID not found for plan:', planKey);
      return NextResponse.json({ error: 'Plan pricing not configured' }, { status: 400 });
    }

    console.log('💰 Plan details:', {
      planKey,
      planName: planFeatures.name,
      price: planFeatures.price,
      trialDays: planFeatures.trialDays,
      priceId
    });

    let customerId = user.stripe_customer_id;

    // Create Stripe customer if doesn't exist
    if (!customerId) {
      console.log('📝 Creating new Stripe customer for:', session.user.email);
      try {
        const customer = await stripe.customers.create({
          email: session.user.email!,
          name: session.user.name || cardholderName,
          metadata: {
            userId: session.user.id,
            planKey: planKey
          },
        });
        customerId = customer.id;
        console.log('✅ Stripe customer created:', customerId);

        // Update user record with customer ID
        const db = env.CASTFORM_DB;
        await db.prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?')
          .bind(customerId, session.user.id)
          .run();
        console.log('✅ User record updated with Stripe customer ID');
      } catch (stripeError) {
        console.error('❌ Failed to create Stripe customer:', stripeError);
        return NextResponse.json({ 
          error: 'Failed to create customer account',
          details: stripeError instanceof Error ? stripeError.message : 'Unknown Stripe error'
        }, { status: 500 });
      }
    } else {
      console.log('👤 Using existing Stripe customer:', customerId);
    }

    // For sandbox testing, skip payment method setup and use subscription default payment collection
    let finalPaymentMethodId: string | null = null;
    
    if (paymentMethodId === 'pm_card_visa') {
      console.log('🧪 Skipping payment method setup for test mode - subscription will collect payment');
      finalPaymentMethodId = null; // Will be handled by subscription creation
    } else {
      // For real payment methods, attach them
      try {
        await stripe.paymentMethods.attach(paymentMethodId, {
          customer: customerId,
        });
        finalPaymentMethodId = paymentMethodId;
        console.log('✅ Payment method attached to customer');
      } catch (stripeError) {
        console.error('❌ Failed to attach payment method:', stripeError);
        return NextResponse.json({ 
          error: 'Failed to setup payment method',
          details: stripeError instanceof Error ? stripeError.message : 'Unknown Stripe error'
        }, { status: 500 });
      }
    }

    // Set as default payment method (only if we have one)
    if (finalPaymentMethodId) {
      try {
        await stripe.customers.update(customerId, {
          invoice_settings: {
            default_payment_method: finalPaymentMethodId,
          },
        });
        console.log('✅ Default payment method set for customer:', customerId);
      } catch (stripeError) {
        console.error('❌ Failed to set default payment method:', stripeError);
        return NextResponse.json({ 
          error: 'Failed to set default payment method',
          details: stripeError instanceof Error ? stripeError.message : 'Unknown Stripe error'
        }, { status: 500 });
      }
    } else {
      console.log('🧪 Skipping default payment method setup for test mode');
    }

    // Check if user is first-time (gets trial if plan supports it)
    const isFirstTimeUser = !user.subscription_status || user.subscription_status === 'inactive';
    const willGetTrial = isFirstTimeUser && planFeatures.trialDays > 0;

    console.log('📊 Subscription setup details:', {
      isFirstTimeUser,
      planTrialDays: planFeatures.trialDays,
      willGetTrial
    });

    // Create subscription
    const subscriptionData: Stripe.SubscriptionCreateParams = {
      customer: customerId,
      items: [{ price: priceId }],
      payment_settings: {
        payment_method_types: ['card'],
        save_default_payment_method: 'on_subscription',
      },
      expand: ['latest_invoice.payment_intent'],
      metadata: {
        userId: session.user.id,
        planKey: planKey,
      },
    };

    // Add trial period for first-time users on eligible plans
    if (willGetTrial) {
      subscriptionData.trial_period_days = planFeatures.trialDays;
      console.log(`🎁 Adding ${planFeatures.trialDays}-day trial for first-time user`);
    }

    let subscription;
    try {
      subscription = await stripe.subscriptions.create(subscriptionData);
      console.log('✅ Stripe subscription created:', subscription.id, 'Status:', subscription.status);
    } catch (stripeError) {
      console.error('❌ Failed to create Stripe subscription:', stripeError);
      return NextResponse.json({ 
        error: 'Failed to create subscription',
        details: stripeError instanceof Error ? stripeError.message : 'Unknown Stripe error'
      }, { status: 500 });
    }

    // Update user status in database
    try {
      const db = env.CASTFORM_DB;
      const updateResult = await db.prepare(`
        UPDATE users 
        SET subscription_status = 'active', can_make_calls = TRUE, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).bind(session.user.id).run();

      console.log('✅ User subscription status updated:', {
        success: updateResult.success,
        userId: session.user.id,
        subscriptionStatus: 'active',
        canMakeCalls: true
      });

      if (!updateResult.success) {
        console.error('❌ Failed to update user subscription status in database');
        return NextResponse.json({ 
          error: 'Subscription created but failed to update user status',
          details: 'Database update failed'
        }, { status: 500 });
      }
    } catch (dbError) {
      console.error('❌ Database error updating user status:', dbError);
      return NextResponse.json({ 
        error: 'Subscription created but failed to update user status',
        details: dbError instanceof Error ? dbError.message : 'Unknown database error'
      }, { status: 500 });
    }

    const responseData = {
      success: true,
      subscriptionId: subscription.id,
      customerId: customerId,
      planKey: planKey,
      trialDays: willGetTrial ? planFeatures.trialDays : 0,
      message: willGetTrial 
        ? `Successfully started ${planFeatures.name} with ${planFeatures.trialDays}-day trial`
        : `Successfully subscribed to ${planFeatures.name}`
    };

    console.log('🎉 Subscription setup complete:', responseData);
    return NextResponse.json(responseData);

  } catch (error) {
    console.error('🚨 Subscription setup error:', error);
    
    if (error instanceof z.ZodError) {
      console.log('❌ Validation error:', error.issues);
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.issues
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Failed to setup subscription',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 