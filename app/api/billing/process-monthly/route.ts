import { NextRequest, NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import Stripe from 'stripe';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const context = getRequestContext();
    const db = context.env.CASTFORM_DB;
    const stripeSecretKey = context.env.STRIPE_SECRET_KEY;

    console.log('📅 Starting monthly usage billing process...');

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2024-06-20' as any,
    });

    // Get all users with unbilled usage (any amount)
    const usersWithUnbilledUsage = await db.prepare(`
      SELECT DISTINCT u.id, u.stripe_customer_id, u.subscription_status, SUM(c.cost) as total_unbilled
      FROM users u
      JOIN calls c ON u.id = c.user_id
      WHERE c.billing_status = 'unbilled' 
        AND u.stripe_customer_id IS NOT NULL
        AND u.subscription_status = 'active'
        AND c.cost > 0
      GROUP BY u.id, u.stripe_customer_id, u.subscription_status
    `).all<{
      id: string;
      stripe_customer_id: string;
      subscription_status: string;
      total_unbilled: number;
    }>();

    console.log(`💰 Found ${usersWithUnbilledUsage.results?.length || 0} users with unbilled usage`);

    const results = [];

    for (const user of usersWithUnbilledUsage.results || []) {
      try {
        console.log(`💳 Processing monthly billing for user ${user.id}: $${(user.total_unbilled / 100).toFixed(2)}`);

        // Create usage invoice for any unbilled amount (not just $25+)
        const invoice = await stripe.invoices.create({
          customer: user.stripe_customer_id,
          description: `Monthly usage charges for voice calls: $${(user.total_unbilled / 100).toFixed(2)}`,
          auto_advance: true,
          metadata: {
            user_id: user.id,
            billing_type: 'monthly_usage',
            amount_cents: user.total_unbilled.toString(),
          },
        });

        // Add invoice item
        await stripe.invoiceItems.create({
          customer: user.stripe_customer_id,
          invoice: invoice.id,
          amount: user.total_unbilled,
          currency: 'usd',
          description: `Voice call usage charges`,
        });

        // Finalize invoice
        if (invoice.id) {
          await stripe.invoices.finalizeInvoice(invoice.id);
        }

        // Mark calls as billed
        await db.prepare(`
          UPDATE calls 
          SET billing_status = 'billed' 
          WHERE user_id = ? AND billing_status = 'unbilled'
        `).bind(user.id).run();

        // Record invoice in database
        await db.prepare(`
          INSERT INTO invoices (id, user_id, invoice_type, amount, status, hosted_invoice_url, created_at)
          VALUES (?, ?, 'monthly_usage', ?, 'open', ?, CURRENT_TIMESTAMP)
        `).bind(
          invoice.id,
          user.id,
          user.total_unbilled,
          invoice.hosted_invoice_url
        ).run();

        results.push({
          userId: user.id,
          amount: user.total_unbilled,
          invoiceId: invoice.id,
          status: 'success'
        });

        console.log(`✅ Monthly invoice created for user ${user.id}: ${invoice.id}`);

      } catch (error) {
        console.error(`❌ Monthly billing failed for user ${user.id}:`, error);
        results.push({
          userId: user.id,
          amount: user.total_unbilled,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Monthly billing process completed',
      processedUsers: results.length,
      results
    });

  } catch (error) {
    console.error('🚨 Monthly billing process error:', error);
    return NextResponse.json({ 
      error: 'Monthly billing failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
} 