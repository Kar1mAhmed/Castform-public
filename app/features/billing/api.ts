import { apiRequest } from '@/lib/api-client';

/** `GET /api/billing/dashboard` response. */
export interface BillingDashboardData {
  subscriptionStatus: string;
  canMakeCall: boolean;
  totalUnbilledCost: number;
  totalBilledCost: number;
  unbilledCallCount: number;
  unbilledTotalMinutes: number;
  unbilledSuccessfulCalls: number;
  unbilledFailedCalls: number;
  totalCallCount: number;
  totalSuccessfulCalls: number;
  thresholdAmount: number;
  percentageToThreshold: number;
  remainingUsage: number;
  hasExceededUsageLimit: boolean;
  hasUnpaidInvoices: boolean;
  needsPaymentRetry: boolean;
  recentCalls: Array<{
    id: string;
    call_name: string;
    cost: number | null;
    status: string;
    created_at: string;
  }>;
  currentPeriodEnd: string | null;
  subscriptionId: string | null;
  recentInvoices: BillingInvoice[];
}

export interface BillingInvoice {
  id: string;
  amount: number;
  status: string;
  invoice_type: string;
  created_at: string;
  hosted_invoice_url: string | null;
}

/** `GET /api/billing/plan-info` response. */
export interface PlanInfo {
  planKey: string | null;
  planName: string;
  subscriptionStatus: string;
  features: string[];
  supportLevel: string;
  techSupportHours: number;
  trialDays: number;
}

/** The subset of a plan definition the UI renders. */
export interface BillingPlan {
  name: string;
  price: number;
  trialDays: number;
  features: string[];
  supportLevel: string;
  techSupportHours: number;
  onboardingCall: boolean;
}

/** An entry of `GET /api/billing/plans`. */
export interface PlanWithPrice {
  key: string;
  plan: BillingPlan;
  productId: string;
  priceId: string;
}

interface RedirectResponse {
  url?: string;
}

export const billingApi = {
  /** `GET /api/billing/dashboard` */
  dashboard: () =>
    apiRequest<BillingDashboardData>('/api/billing/dashboard', {
      errorMessage: 'Failed to fetch dashboard data',
    }),

  /** `GET /api/billing/plan-info` */
  planInfo: () =>
    apiRequest<PlanInfo>('/api/billing/plan-info', { errorMessage: 'Failed to fetch plan info' }),

  /** `GET /api/billing/plans` */
  plans: async (): Promise<PlanWithPrice[]> =>
    (
      await apiRequest<{ plans: PlanWithPrice[] }>('/api/billing/plans', {
        errorMessage: 'Failed to fetch plans',
      })
    ).plans,

  /** `POST /api/billing/subscribe` — returns the Stripe Checkout URL. */
  subscribe: async (planKey: string, priceId: string): Promise<string | undefined> =>
    (
      await apiRequest<RedirectResponse>('/api/billing/subscribe', {
        method: 'POST',
        json: { planKey, priceId },
        errorMessage: 'Failed to start subscription process',
      })
    ).url,

  /** `POST /api/billing/manage` — returns the Stripe billing portal URL. */
  manage: async (): Promise<string | undefined> =>
    (
      await apiRequest<RedirectResponse>('/api/billing/manage', {
        method: 'POST',
        errorMessage: 'Failed to open billing portal',
      })
    ).url,
};
