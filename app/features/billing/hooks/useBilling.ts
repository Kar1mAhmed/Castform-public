'use client';

import { useCallback } from 'react';
import { useResource } from '@/hooks/useResource';
import { billingApi, type PlanInfo, type PlanWithPrice } from '../api';

/** Usage / invoice summary from `GET /api/billing/dashboard`. */
export function useBillingDashboard() {
  return useResource(billingApi.dashboard);
}

const NO_PLANS: PlanWithPrice[] = [];

/** Current plan info (`null` if it failed to load) and the plans available for purchase. */
export function usePlans() {
  const loadPlanInfo = useCallback(
    () => billingApi.planInfo().catch((): PlanInfo | null => null),
    [],
  );
  const planInfo = useResource(loadPlanInfo);
  const plans = useResource(billingApi.plans, { initialData: NO_PLANS });

  return {
    planInfo: planInfo.data ?? null,
    plans: plans.data ?? NO_PLANS,
    isLoading: planInfo.isLoading || plans.isLoading,
  };
}

/** Redirect the browser to a Stripe Checkout / portal URL. */
export function redirectTo(url: string | undefined) {
  if (url) window.location.href = url;
}
