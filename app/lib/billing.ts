/** @deprecated use '@/server/services/billing.service' */
export {
  getUserPlanInfo,
  checkUserCallEligibility,
  checkAndChargeUsage,
  getBillingDashboardData,
  getUserUsageStats,
  blockUserForFailedPayment,
  unblockUserAfterPayment,
  createPaymentRetrySession,
} from '@/server/services/billing.service';

/** @deprecated use '@/server/services/billing.types' */
export type { UserCallEligibility, UserPlanInfo, BillingDashboardData } from '@/server/services/billing.types';
