'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import PlanSelector from './PlanSelector';
import { getErrorMessage } from '@/lib/api-client';
import { billingApi } from '@/features/billing/api';
import { redirectTo, useBillingDashboard, usePlans } from '@/features/billing/hooks/useBilling';
import { PlanOverviewCard } from '@/features/billing/components/PlanOverviewCard';
import {
  BillingAlerts,
  UsageDetails,
  UsageOverview,
} from '@/features/billing/components/UsageOverview';
import { InvoicesList } from '@/features/billing/components/InvoicesList';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { ErrorState, LoadingBlock } from '@/features/shared/ui';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'plans', label: 'Plans' },
  { id: 'usage', label: 'Usage' },
  { id: 'invoices', label: 'Invoices' },
] as const;

type TabId = (typeof TABS)[number]['id'];

/** Statuses for which the user has no usable subscription and must pick a plan. */
const NO_SUBSCRIPTION = new Set(['', 'canceled', 'incomplete']);

export default function BillingDashboard() {
  const dashboard = useBillingDashboard();
  const { planInfo, plans, isLoading: isLoadingPlans } = usePlans();
  const [isManaging, setIsManaging] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const handlePlanSelect = async (planKey: string, priceId: string) => {
    try {
      redirectTo(await billingApi.subscribe(planKey, priceId));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to start subscription process'));
    }
  };

  const handleManageSubscription = async () => {
    setIsManaging(true);
    try {
      redirectTo(await billingApi.manage());
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to open billing portal'));
    } finally {
      setIsManaging(false);
    }
  };

  if (dashboard.isLoading || isLoadingPlans) {
    return <LoadingBlock label="Loading billing information..." className="min-h-[400px]" />;
  }

  if (dashboard.error || !dashboard.data) {
    return (
      <ErrorState
        title="Couldn't load billing information"
        message={dashboard.error}
        onRetry={dashboard.reload}
      />
    );
  }

  const data = dashboard.data;
  const planSelector = (
    <PlanSelector
      plans={plans}
      currentPlanKey={planInfo?.planKey || null}
      onPlanSelect={handlePlanSelect}
    />
  );

  // Without a subscription, only the plan picker is shown.
  if (!planInfo || NO_SUBSCRIPTION.has(planInfo.subscriptionStatus || '')) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold tracking-tight text-foreground">
            Choose Your Plan
          </h2>
          <p className="mb-8 text-muted-foreground">
            Select the plan that best fits your needs. You can upgrade or downgrade at any time.
          </p>
        </div>
        {planSelector}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PlanOverviewCard
        planInfo={planInfo}
        plans={plans}
        isManaging={isManaging}
        onManage={handleManageSubscription}
      />

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabId)}>
        <TabsList aria-label="Billing sections" className="max-w-full overflow-x-auto">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <UsageOverview data={data} />
          <BillingAlerts data={data} />
        </TabsContent>
        <TabsContent value="plans" className="space-y-6">
          <div>
            <h3 className="mb-2 text-lg font-semibold">Choose Your Plan</h3>
            <p className="text-muted-foreground">
              Select the plan that best fits your needs. You can upgrade or downgrade at any time.
            </p>
          </div>
          {planSelector}
        </TabsContent>
        <TabsContent value="usage">
          <UsageDetails data={data} />
        </TabsContent>
        <TabsContent value="invoices">
          <InvoicesList invoices={data.recentInvoices} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
