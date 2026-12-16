import { apiRequest } from '@/lib/api-client';

export interface AdminCredentials {
  username: string;
  password: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
  subscription_status: string | null;
  subscription_end: string | null;
  can_make_calls: boolean | null;
  stripe_customer_id: string | null;
  agent_count: number;
  call_count: number;
  contact_count: number;
  phone_number_count: number;
  total_call_cost: number;
}

export interface AdminStats {
  total_users: number;
  active_subscribers: number;
  total_agents: number;
  total_calls: number;
  total_contacts: number;
  total_revenue: number;
}

export interface AdminOverview {
  users: AdminUser[];
  stats: AdminStats;
}

/** Admin routes use HTTP Basic auth and are not scoped to a team context. */
function authHeaders({ username, password }: AdminCredentials): Record<string, string> {
  return { Authorization: `Basic ${btoa(`${username}:${password}`)}` };
}

export const adminApi = {
  /** `GET /api/admin/users` — throws `ApiError` with status 401 on bad credentials. */
  overview: (credentials: AdminCredentials) =>
    apiRequest<AdminOverview>('/api/admin/users', {
      headers: authHeaders(credentials),
      includeContext: false,
      errorMessage: 'Failed to load admin data',
    }),

  /** `POST /api/admin/cancel-subscription` */
  cancelSubscription: (credentials: AdminCredentials, userId: string) =>
    apiRequest<{ success?: boolean; message?: string }>('/api/admin/cancel-subscription', {
      method: 'POST',
      headers: authHeaders(credentials),
      includeContext: false,
      json: { userId },
      errorMessage: 'Failed to cancel subscription',
    }),
};
