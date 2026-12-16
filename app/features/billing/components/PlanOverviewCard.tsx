import {
  Building,
  CreditCard,
  Crown,
  ExternalLink,
  Star,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusPill, Spinner } from '@/features/shared/ui';
import type { PlanInfo, PlanWithPrice } from '../api';

const PLAN_ICONS: Record<string, LucideIcon> = {
  essential: Star,
  assisted: Zap,
  customized: Crown,
  enterprise: Building,
};

export function getPlanIcon(planKey: string | null): LucideIcon {
  return (planKey && PLAN_ICONS[planKey]) || CreditCard;
}

function SubscriptionStatus({ status }: { status: string }) {
  if (status === 'active') return <StatusPill tone="success">Active</StatusPill>;
  if (status === 'trialing') return <StatusPill tone="info">Trial</StatusPill>;
  return <StatusPill tone="danger">{status}</StatusPill>;
}

interface PlanOverviewCardProps {
  planInfo: PlanInfo;
  plans: PlanWithPrice[];
  isManaging: boolean;
  onManage: () => void;
}

export function PlanOverviewCard({ planInfo, plans, isManaging, onManage }: PlanOverviewCardProps) {
  const Icon = getPlanIcon(planInfo.planKey);
  const price = plans.find((p) => p.key === planInfo.planKey)?.plan.price || 0;
  const isTrial = planInfo.subscriptionStatus === 'trialing';

  return (
    <Card className="border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
            <div>
              <CardTitle className="text-gray-900 dark:text-gray-100">
                {planInfo.planName}
              </CardTitle>
              <CardDescription className="mt-1 flex items-center gap-2">
                <span className="text-gray-600 dark:text-gray-400">Status:</span>
                <SubscriptionStatus status={planInfo.subscriptionStatus} />
              </CardDescription>
            </div>
          </div>
          <Button onClick={onManage} disabled={isManaging} variant="outline">
            {isManaging ? (
              <Spinner size="sm" label={null} className="mr-2 text-current" />
            ) : (
              <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {isManaging ? 'Opening...' : 'Manage Subscription'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-gray-700/30">
            <dt className="mb-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              Current Plan
            </dt>
            <dd className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {planInfo.planName}
            </dd>
            <dd className="mt-1 text-xs text-gray-600 dark:text-gray-400">${price}/month</dd>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-gray-700/30">
            <dt className="mb-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              Next Billing Date
            </dt>
            <dd className="text-lg font-semibold text-gray-800 dark:text-gray-200">
              {isTrial ? 'After trial ends' : 'Next month'}
            </dd>
            <dd className="mt-1 text-xs text-gray-600 dark:text-gray-400">
              {isTrial ? '30-day free trial active' : 'Monthly billing cycle'}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
