import 'server-only';
import { execute, queryAll, queryFirst } from '../query';

/**
 * SQL for billing: the billing columns on `users`, call usage
 * (`calls.billing_status`), `subscriptions` and `invoices`.
 *
 * Note: `calls.cost` is in US dollars (as reported by Vapi), while
 * `invoices.amount` is in cents. Cost sums returned here are dollars.
 */

export interface UserBillingRow {
  id: string;
  name: string | null;
  email: string | null;
  stripe_customer_id: string | null;
  subscription_status: string;
  can_make_calls: boolean | number;
}

export interface UsageSummaryRow {
  total_cost: number | null;
  call_count: number;
  total_duration: number | null;
  successful_calls: number | null;
  failed_calls: number | null;
}

export interface RecentCallRow {
  id: string;
  call_name: string;
  cost: number | null;
  status: string;
  created_at: string;
}

export interface InvoiceRow {
  id: string;
  amount: number;
  status: string;
  invoice_type: string;
  created_at: string;
  hosted_invoice_url: string | null;
}

export interface UnbilledUsageByUserRow {
  id: string;
  stripe_customer_id: string;
  subscription_status: string;
  total_unbilled: number;
}

// ---------------------------------------------------------------- users

export function findUserBilling(userId: string) {
  return queryFirst<UserBillingRow>(
    `SELECT id, name, email, stripe_customer_id, subscription_status, can_make_calls
     FROM users WHERE id = ?`,
    userId,
  );
}

export async function findUserIdByCustomerId(customerId: string): Promise<string | null> {
  const row = await queryFirst<{ id: string }>('SELECT id FROM users WHERE stripe_customer_id = ?', customerId);
  return row?.id ?? null;
}

export function setStripeCustomerId(userId: string, customerId: string) {
  return execute('UPDATE users SET stripe_customer_id = ? WHERE id = ?', customerId, userId);
}

/** Sets the user's subscription status and whether they may place calls. */
export function setUserSubscriptionState(
  userId: string,
  subscriptionStatus: string,
  canMakeCalls: boolean,
  options: { touchUpdatedAt?: boolean } = {},
) {
  const touch = options.touchUpdatedAt ? ', updated_at = CURRENT_TIMESTAMP' : '';
  return execute(
    `UPDATE users SET subscription_status = ?, can_make_calls = ?${touch} WHERE id = ?`,
    subscriptionStatus,
    canMakeCalls ? 1 : 0,
    userId,
  );
}

// ---------------------------------------------------------------- usage

export async function getUnbilledUsageTotal(userId: string): Promise<number> {
  const row = await queryFirst<{ total: number | null }>(
    `SELECT SUM(cost) AS total FROM calls WHERE user_id = ? AND billing_status = 'unbilled'`,
    userId,
  );
  return row?.total ?? 0;
}

export async function getBilledUsageTotal(userId: string): Promise<number> {
  const row = await queryFirst<{ total: number | null }>(
    `SELECT SUM(cost) AS total FROM calls WHERE user_id = ? AND billing_status = 'billed'`,
    userId,
  );
  return row?.total ?? 0;
}

export function getUnbilledUsageSummary(userId: string) {
  return queryFirst<UsageSummaryRow>(
    `SELECT
       SUM(cost) AS total_cost,
       COUNT(*) AS call_count,
       SUM(duration) AS total_duration,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS successful_calls,
       SUM(CASE WHEN status NOT IN ('completed', 'in-progress') THEN 1 ELSE 0 END) AS failed_calls
     FROM calls
     WHERE user_id = ? AND billing_status = 'unbilled'`,
    userId,
  );
}

export async function countCalls(userId: string): Promise<number> {
  const row = await queryFirst<{ n: number }>('SELECT COUNT(*) AS n FROM calls WHERE user_id = ?', userId);
  return row?.n ?? 0;
}

export async function countSuccessfulCalls(userId: string): Promise<number> {
  const row = await queryFirst<{ n: number }>(
    `SELECT COUNT(*) AS n FROM calls WHERE user_id = ? AND status = 'completed'`,
    userId,
  );
  return row?.n ?? 0;
}

export function listRecentCalls(userId: string, limit = 10) {
  return queryAll<RecentCallRow>(
    `SELECT id, call_name, cost, status, created_at
     FROM calls WHERE user_id = ?
     ORDER BY created_at DESC LIMIT ?`,
    userId,
    limit,
  );
}

/**
 * Atomically marks the user's unbilled calls that already have a cost as
 * billed and returns exactly those rows. Because the UPDATE and RETURNING
 * happen in one statement, two concurrent billing runs can never claim
 * (and charge) the same call. Calls still waiting for their cost are left
 * unbilled so they are charged once the cost is known.
 */
export function claimUnbilledCalls(userId: string) {
  return queryAll<{ id: string; cost: number | null }>(
    `UPDATE calls SET billing_status = 'billed'
     WHERE user_id = ? AND billing_status = 'unbilled' AND cost IS NOT NULL
     RETURNING id, cost`,
    userId,
  );
}

/**
 * Marks the user's priced, unbilled calls created up to `throughIso` as
 * billed (after they were paid via a one-off checkout) and returns them.
 * datetime() normalises both ISO and `YYYY-MM-DD HH:MM:SS` timestamps.
 */
export function markCallsBilledThrough(userId: string, throughIso: string) {
  return queryAll<{ id: string; cost: number | null }>(
    `UPDATE calls SET billing_status = 'billed'
     WHERE user_id = ? AND billing_status = 'unbilled' AND cost IS NOT NULL
       AND datetime(created_at) <= datetime(?)
     RETURNING id, cost`,
    userId,
    throughIso,
  );
}

/** D1 caps bound parameters per statement; stay well below it. */
const MAX_IDS_PER_STATEMENT = 90;

/** Puts previously claimed calls back to unbilled (e.g. when invoicing failed). */
export async function releaseClaimedCalls(callIds: string[]) {
  for (let i = 0; i < callIds.length; i += MAX_IDS_PER_STATEMENT) {
    const chunk = callIds.slice(i, i + MAX_IDS_PER_STATEMENT);
    await execute(
      `UPDATE calls SET billing_status = 'unbilled'
       WHERE billing_status = 'billed' AND id IN (${chunk.map(() => '?').join(', ')})`,
      ...chunk,
    );
  }
}

/** Active subscribers with a Stripe customer and a positive unbilled balance. */
export function listUsersWithUnbilledUsage() {
  return queryAll<UnbilledUsageByUserRow>(
    `SELECT u.id, u.stripe_customer_id, u.subscription_status, SUM(c.cost) AS total_unbilled
     FROM users u
     JOIN calls c ON u.id = c.user_id
     WHERE c.billing_status = 'unbilled'
       AND u.stripe_customer_id IS NOT NULL
       AND u.subscription_status = 'active'
       AND c.cost > 0
     GROUP BY u.id, u.stripe_customer_id, u.subscription_status`,
  );
}

// -------------------------------------------------------- subscriptions

export function findLatestActiveSubscription(userId: string) {
  return queryFirst<{ id: string; current_period_end: string }>(
    `SELECT id, current_period_end FROM subscriptions
     WHERE user_id = ? AND status = 'active'
     ORDER BY created_at DESC LIMIT 1`,
    userId,
  );
}

export function upsertSubscription(id: string, userId: string, status: string, currentPeriodEnd: string | null) {
  return execute(
    `INSERT OR REPLACE INTO subscriptions (id, user_id, status, current_period_end, updated_at)
     VALUES (?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP), CURRENT_TIMESTAMP)`,
    id,
    userId,
    status,
    currentPeriodEnd,
  );
}

export function markSubscriptionCanceled(subscriptionId: string) {
  return execute(
    `UPDATE subscriptions SET status = 'canceled', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    subscriptionId,
  );
}

export function markUserSubscriptionsCanceled(userId: string) {
  return execute(`UPDATE subscriptions SET status = 'canceled' WHERE user_id = ?`, userId);
}

// ------------------------------------------------------------- invoices

export function listRecentInvoices(userId: string, limit = 5) {
  return queryAll<InvoiceRow>(
    `SELECT id, amount, status, invoice_type, created_at, hosted_invoice_url
     FROM invoices WHERE user_id = ?
     ORDER BY created_at DESC LIMIT ?`,
    userId,
    limit,
  );
}

/** Inserts (or replaces, keyed by Stripe id) an invoice record. */
export function upsertInvoice(invoice: {
  id: string;
  userId: string;
  type: string;
  amount: number;
  status: string;
  hostedInvoiceUrl: string | null;
}) {
  return execute(
    `INSERT OR REPLACE INTO invoices (id, user_id, invoice_type, amount, status, hosted_invoice_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    invoice.id,
    invoice.userId,
    invoice.type,
    invoice.amount,
    invoice.status,
    invoice.hostedInvoiceUrl,
  );
}
