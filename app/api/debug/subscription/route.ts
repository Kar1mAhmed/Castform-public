import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRequestContext } from '@cloudflare/next-on-pages';
import { checkUserCallEligibility } from '@/lib/billing';
import { getUserById } from '@/lib/user';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    console.log('🔍 Debugging subscription for user:', userId);

    // Get user data from getUserById (used by auth session)
    const userFromAuth = await getUserById(userId);
    
    // Get user data directly from database (used by checkUserCallEligibility)
    const context = getRequestContext();
    const db = context.env.CASTFORM_DB;
    
    const userFromDb = await db.prepare(`
      SELECT id, email, subscription_status, can_make_calls, stripe_customer_id, created_at, updated_at
      FROM users 
      WHERE id = ?
    `).bind(userId).first();

    // Check call eligibility
    const eligibility = await checkUserCallEligibility(userId);

    // Get subscription data
    const subscriptionData = await db.prepare(`
      SELECT id, user_id, status, current_period_end, updated_at
      FROM subscriptions 
      WHERE user_id = ?
      ORDER BY updated_at DESC
      LIMIT 1
    `).bind(userId).first();

    // Get recent invoices
    const recentInvoices = await db.prepare(`
      SELECT id, user_id, invoice_type, amount, status, created_at
      FROM invoices 
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 3
    `).bind(userId).all();

    const debugInfo = {
      userId,
      timestamp: new Date().toISOString(),
      sessionUser: {
        id: session.user.id,
        email: session.user.email,
        subscription_status: (session.user as any).subscription_status,
        can_make_calls: (session.user as any).can_make_calls,
      },
      userFromAuth: userFromAuth ? {
        id: userFromAuth.id,
        email: userFromAuth.email,
        subscription_status: userFromAuth.subscription_status,
        can_make_calls: userFromAuth.can_make_calls,
        stripe_customer_id: userFromAuth.stripe_customer_id,
        updated_at: userFromAuth.updated_at,
      } : null,
      userFromDb,
      eligibility,
      subscriptionData,
      recentInvoices: recentInvoices.results || [],
    };

    console.log('🔍 Subscription debug info:', JSON.stringify(debugInfo, null, 2));

    return NextResponse.json(debugInfo);
  } catch (error) {
    console.error('🚨 Debug subscription error:', error);
    return NextResponse.json({ 
      error: 'Debug failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
} 