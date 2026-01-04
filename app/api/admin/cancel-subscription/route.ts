import { NextRequest, NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import Stripe from 'stripe';

export const runtime = 'edge';

// Admin authentication middleware
function authenticateAdmin(request: NextRequest) {
    const { env } = getRequestContext();
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Basic ')) {
        return false;
    }
    
    const base64Credentials = authHeader.slice(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    
    return username === (env as any).ADMIN_USERNAME && password === (env as any).ADMIN_PASSWORD;
}

export async function POST(request: NextRequest) {
    try {
        // Authenticate admin
        if (!authenticateAdmin(request)) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { 
                    status: 401,
                    headers: {
                        'WWW-Authenticate': 'Basic realm="Admin Panel"'
                    }
                }
            );
        }

        const body = await request.json() as { userId: string };
        const userId = body.userId;

        if (!userId) {
            return NextResponse.json(
                { error: 'User ID is required' },
                { status: 400 }
            );
        }

        const { env } = getRequestContext();
        const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;
        const stripe = new Stripe(stripeSecretKey, {
            apiVersion: '2024-06-20' as any,
        });

        // Get user's Stripe customer ID and current subscription
        const userResult = await env.CASTFORM_DB.prepare(`
            SELECT stripe_customer_id, subscription_status, name, email
            FROM users 
            WHERE id = ?
        `).bind(userId).first<{
            stripe_customer_id: string | null;
            subscription_status: string;
            name: string;
            email: string;
        }>();

        if (!userResult) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        if (!userResult.stripe_customer_id) {
            return NextResponse.json(
                { error: 'User does not have a Stripe customer ID' },
                { status: 400 }
            );
        }

        // Get active and trialing subscriptions from Stripe
        const subscriptions = await stripe.subscriptions.list({
            customer: userResult.stripe_customer_id,
            status: 'all',
            limit: 10
        });

        // Filter for active or trialing subscriptions
        const activeSubscriptions = subscriptions.data.filter(sub => 
            sub.status === 'active' || sub.status === 'trialing'
        );

        if (activeSubscriptions.length === 0) {
            return NextResponse.json(
                { error: 'No active or trialing subscriptions found for this user' },
                { status: 400 }
            );
        }

        // Cancel all active and trialing subscriptions
        const cancelledSubscriptions = [];
        for (const subscription of activeSubscriptions) {
            const cancelledSub = await stripe.subscriptions.cancel(subscription.id, {
                prorate: true // Prorate the cancellation
            });
            cancelledSubscriptions.push(cancelledSub.id);
        }

        // Update user status in database
        await env.CASTFORM_DB.prepare(`
            UPDATE users 
            SET subscription_status = 'canceled', can_make_calls = FALSE
            WHERE id = ?
        `).bind(userId).run();

        // Update subscription records in database
        await env.CASTFORM_DB.prepare(`
            UPDATE subscriptions 
            SET status = 'canceled'
            WHERE user_id = ?
        `).bind(userId).run();

        console.log(`Admin cancelled subscription for user ${userId} (${userResult.email}). Cancelled subscriptions: ${cancelledSubscriptions.join(', ')}`);

        return NextResponse.json({
            success: true,
            message: `Successfully cancelled subscription for ${userResult.name} (${userResult.email})`,
            cancelledSubscriptions,
            user: {
                id: userId,
                name: userResult.name,
                email: userResult.email
            }
        });

    } catch (error) {
        console.error('Admin subscription cancellation error:', error);
        return NextResponse.json(
            { error: 'Failed to cancel subscription' },
            { status: 500 }
        );
    }
}
