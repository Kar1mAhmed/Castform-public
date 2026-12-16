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
      s.current_period_end AS subscription_end,
      COUNT(DISTINCT a.id) AS agent_count,
      COUNT(DISTINCT c.id) AS call_count,
      COUNT(DISTINCT ct.id) AS contact_count,
      COUNT(DISTINCT pn.id) AS phone_number_count,
      COALESCE(SUM(c.cost), 0) AS total_call_cost
    FROM users u
    LEFT JOIN agents a ON u.id = a.user_id
    LEFT JOIN calls c ON u.id = c.user_id
    LEFT JOIN contactlists cl ON u.id = cl.user_id
    LEFT JOIN contacts ct ON cl.id = ct.list_id
    LEFT JOIN phone_numbers pn ON u.id = pn.user_id
    LEFT JOIN subscriptions s ON u.id = s.user_id
    GROUP BY u.id, u.name, u.email, u.created_at, u.subscription_status,
             u.can_make_calls, u.stripe_customer_id, s.current_period_end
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
