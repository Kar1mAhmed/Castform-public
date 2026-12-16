/**
 * Billing data shapes returned by the billing service. Kept free of
 * server-only imports so client components can import them as types.
 */

export interface UserCallEligibility {
  canMakeCall: boolean;
  reason?: string;
  currentUsage: number;
  thresholdAmount: number;
  subscriptionStatus: string;
}

export interface UserPlanInfo {
  planKey: string | null;
  planName: string;
  subscriptionStatus: string;
  features: string[];
  supportLevel: string;
  techSupportHours: number;
  trialDays: number;
}

export interface BillingDashboardData {
  // User subscription info
  subscriptionStatus: string;
  canMakeCall: boolean;
  stripeCustomerId: string | null;

  // Usage statistics
  totalUnbilledCost: number;
  totalBilledCost: number;
  unbilledCallCount: number;
  totalCallCount: number;
  thresholdAmount: number;
  percentageToThreshold: number;
  remainingUsage: number;
  unbilledTotalMinutes: number;
  unbilledSuccessfulCalls: number;
  unbilledFailedCalls: number;
  totalSuccessfulCalls: number;

  // Payment status flags
  hasExceededUsageLimit: boolean;
  hasUnpaidInvoices: boolean;
  needsPaymentRetry: boolean;

  // Recent activity
  recentCalls: Array<{
    id: string;
    call_name: string;
    cost: number | null;
    status: string;
    created_at: string;
  }>;

  // Subscription details
  currentPeriodEnd: string | null;
  subscriptionId: string | null;

  // Invoice history
  recentInvoices: Array<{
    id: string;
    amount: number;
    status: string;
    invoice_type: string;
    created_at: string;
    hosted_invoice_url: string | null;
  }>;
}

export interface UserUsageStats {
  totalUnbilledCost: number;
  totalBilledCost: number;
  callCount: number;
  thresholdAmount: number;
  percentageToThreshold: number;
}

export interface SetupSubscriptionResult {
  success: true;
  subscriptionId: string;
  customerId: string;
  planKey: string;
  trialDays: number;
  message: string;
}

export interface MonthlyBillingResult {
  userId: string;
  amount: number;
  invoiceId?: string;
  status: 'success' | 'failed';
  error?: string;
}
