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

export async function GET(request: NextRequest) {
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

        const { env } = getRequestContext();
        
        // Get all users with their statistics
        const usersQuery = `
            SELECT 
                u.id,
                u.name,
                u.email,
                u.created_at,
                u.subscription_status,
                u.can_make_calls,
                u.stripe_customer_id,
                s.current_period_end as subscription_end,
                COUNT(DISTINCT a.id) as agent_count,
                COUNT(DISTINCT c.id) as call_count,
                COUNT(DISTINCT ct.id) as contact_count,
                COUNT(DISTINCT pn.id) as phone_number_count,
                COALESCE(SUM(c.cost), 0) as total_call_cost
            FROM Users u
            LEFT JOIN Agents a ON u.id = a.user_id
            LEFT JOIN Calls c ON u.id = c.user_id
            LEFT JOIN ContactLists cl ON u.id = cl.user_id
            LEFT JOIN Contacts ct ON cl.id = ct.list_id
            LEFT JOIN phone_numbers pn ON u.id = pn.user_id
            LEFT JOIN subscriptions s ON u.id = s.user_id
            GROUP BY u.id, u.name, u.email, u.created_at, u.subscription_status, 
                     u.can_make_calls, u.stripe_customer_id, s.current_period_end
            ORDER BY u.created_at DESC
        `;

        const users = await env.CASTFORM_DB.prepare(usersQuery).all();

        // Initialize Stripe to get real-time subscription data
        const stripeSecretKey = process.env.STRIPE_SECRET_KEY!;
        const stripe = new Stripe(stripeSecretKey, {
            apiVersion: '2024-06-20' as any,
        });

        // Enhance user data with real-time Stripe subscription status
        const enhancedUsers = await Promise.all(
            users.results.map(async (user: any) => {
                if (user.stripe_customer_id) {
                    try {
                        // Get active subscriptions from Stripe
                        const subscriptions = await stripe.subscriptions.list({
                            customer: user.stripe_customer_id,
                            status: 'all',
                            limit: 1
                        });

                        // Find active or trialing subscription
                        const activeSubscription = subscriptions.data.find(sub => 
                            sub.status === 'active' || sub.status === 'trialing'
                        );

                        if (activeSubscription) {
                            return {
                                ...user,
                                subscription_status: activeSubscription.status,
                                subscription_end: (activeSubscription as any).current_period_end 
                                    ? new Date((activeSubscription as any).current_period_end * 1000).toISOString()
                                    : null
                            };
                        }
                    } catch (error) {
                        console.error(`Error fetching Stripe data for user ${user.id}:`, error);
                    }
                }
                return user;
            })
        );

        // Get platform statistics
        const statsQuery = `
            SELECT 
                (SELECT COUNT(*) FROM Users) as total_users,
                (SELECT COUNT(*) FROM Users WHERE subscription_status = 'active') as active_subscribers,
                (SELECT COUNT(*) FROM Agents) as total_agents,
                (SELECT COUNT(*) FROM Calls) as total_calls,
                (SELECT COUNT(*) FROM Contacts) as total_contacts,
                (SELECT COALESCE(SUM(cost), 0) FROM Calls) as total_revenue
        `;

        const stats = await env.CASTFORM_DB.prepare(statsQuery).first();

        return NextResponse.json({
            users: enhancedUsers,
            stats: stats
        });

    } catch (error) {
        console.error('Admin API Error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
