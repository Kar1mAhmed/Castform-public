import {
  Building,
  CreditCard,
  Crown,
  ExternalLink,
  Star,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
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
  if (status === 'active') return <Badge variant="success">Active</Badge>;
  if (status === 'trialing') return <Badge variant="info">Trial</Badge>;
  return <Badge variant="destructive">{status}</Badge>;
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
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>{planInfo.planName}</CardTitle>
              <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <span>Status:</span>
                <SubscriptionStatus status={planInfo.subscriptionStatus} />
              </div>
            </div>
          </div>
          <Button onClick={onManage} loading={isManaging} variant="outline">
            {!isManaging && <ExternalLink className="h-4 w-4" aria-hidden="true" />}
            {isManaging ? 'Opening...' : 'Manage Subscription'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-muted/60 p-4">
            <dt className="mb-2 text-sm font-medium text-muted-foreground">Current Plan</dt>
            <dd className="text-lg font-semibold text-foreground">{planInfo.planName}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">${price}/month</dd>
          </div>
          <div className="rounded-lg bg-muted/60 p-4">
            <dt className="mb-2 text-sm font-medium text-muted-foreground">Next Billing Date</dt>
            <dd className="text-lg font-semibold text-foreground">
              {isTrial ? 'After trial ends' : 'Next month'}
            </dd>
            <dd className="mt-1 text-xs text-muted-foreground">
              {isTrial ? '30-day free trial active' : 'Monthly billing cycle'}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
