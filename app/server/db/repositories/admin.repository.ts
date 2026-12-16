import 'server-only';
import { queryAll, queryFirst } from '../query';

/** Read-only reporting queries for the admin panel. */

export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string | null;
  created_at: string;
  subscription_status: string;
  can_make_calls: boolean | number;
  stripe_customer_id: string | null;
  subscription_end: string | null;
  agent_count: number;
  call_count: number;
  contact_count: number;
  phone_number_count: number;
  total_call_cost: number;
}

export interface PlatformStatsRow {
  total_users: number;
  active_subscribers: number;
  total_agents: number;
  total_calls: number;
  total_contacts: number;
  total_revenue: number;
}

/**
 * One row per user. Counters use correlated subqueries: joining agents,
 * calls, contacts, phone numbers and subscriptions in one query multiplies
 * rows, which inflated SUM(cost) and duplicated users with several
 * subscriptions.
 */
export function listUsersWithStats() {
  return queryAll<AdminUserRow>(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.created_at,
      u.subscription_status,
      u.can_make_calls,
      u.stripe_customer_id,
      (SELECT s.current_period_end FROM subscriptions s
        WHERE s.user_id = u.id ORDER BY s.updated_at DESC LIMIT 1) AS subscription_end,
      (SELECT COUNT(*) FROM agents a WHERE a.user_id = u.id) AS agent_count,
      (SELECT COUNT(*) FROM calls c WHERE c.user_id = u.id) AS call_count,
      (SELECT COUNT(*) FROM contacts ct
        JOIN contactlists cl ON cl.id = ct.list_id WHERE cl.user_id = u.id) AS contact_count,
      (SELECT COUNT(*) FROM phone_numbers pn WHERE pn.user_id = u.id) AS phone_number_count,
      (SELECT COALESCE(SUM(c.cost), 0) FROM calls c WHERE c.user_id = u.id) AS total_call_cost
    FROM users u
    ORDER BY u.created_at DESC
  `);
}

export function getPlatformStats() {
  return queryFirst<PlatformStatsRow>(`
    SELECT
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM users WHERE subscription_status = 'active') AS active_subscribers,
      (SELECT COUNT(*) FROM agents) AS total_agents,
      (SELECT COUNT(*) FROM calls) AS total_calls,
      (SELECT COUNT(*) FROM contacts) AS total_contacts,
      (SELECT COALESCE(SUM(cost), 0) FROM calls) AS total_revenue
  `);
}
