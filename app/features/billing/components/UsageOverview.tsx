import {
  AlertTriangle,
  Calendar,
  DollarSign,
  Phone,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { formatCents } from '@/features/shared/lib/format';
import type { BillingDashboardData } from '../api';

function successRate(data: BillingDashboardData) {
  return data.unbilledCallCount > 0
    ? ((data.unbilledSuccessfulCalls / data.unbilledCallCount) * 100).toFixed(1)
    : 0;
}

function UsageCard({
  title,
  value,
  caption,
  icon: Icon,
}: {
  title: string;
  value: React.ReactNode;
  caption: string;
  icon: LucideIcon;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        <p className="text-xs text-muted-foreground">{caption}</p>
      </CardContent>
    </Card>
  );
}

/** Four headline usage cards for the overview tab. */
export function UsageOverview({ data }: { data: BillingDashboardData }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      <UsageCard
        title="Current Usage"
        value={formatCents(data.totalUnbilledCost)}
        caption={`${data.percentageToThreshold.toFixed(1)}% of $${(data.thresholdAmount / 100).toFixed(0)} limit`}
        icon={DollarSign}
      />
      <UsageCard
        title="Total Calls"
        value={data.totalCallCount}
        caption={`${data.unbilledCallCount} unbilled`}
        icon={Phone}
      />
      <UsageCard
        title="Success Rate"
        value={`${successRate(data)}%`}
        caption={`${data.unbilledSuccessfulCalls} successful calls`}
        icon={TrendingUp}
      />
      <UsageCard
        title="Total Minutes"
        value={data.unbilledTotalMinutes}
        caption="Unbilled minutes"
        icon={Calendar}
      />
    </div>
  );
}

/** Usage breakdown for the usage tab. */
export function UsageDetails({ data }: { data: BillingDashboardData }) {
  const items = [
    { label: 'Total Calls', value: data.totalCallCount },
    { label: 'Unbilled Calls', value: data.unbilledCallCount },
    { label: 'Success Rate', value: `${successRate(data)}%` },
    { label: 'Total Minutes', value: data.unbilledTotalMinutes },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usage Details</CardTitle>
        <CardDescription>Detailed breakdown of your current usage</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <div key={item.label} className="rounded-lg bg-muted/60 p-4">
              <dt className="text-sm font-medium text-muted-foreground">{item.label}</dt>
              <dd className="text-2xl font-bold text-foreground">{item.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/** Payment problems that block calling. */
export function BillingAlerts({ data }: { data: BillingDashboardData }) {
  const messages = [
    data.hasExceededUsageLimit &&
      'You have exceeded your usage limit. Please pay outstanding invoices to continue making calls.',
    data.hasUnpaidInvoices &&
      'You have unpaid invoices. Please review and pay them to maintain service.',
    data.needsPaymentRetry && 'Your last payment failed. Please update your payment method.',
  ].filter((message): message is string => !!message);

  if (messages.length === 0) return null;

  return (
    <Alert variant="destructive" title="Action Required" icon={AlertTriangle}>
      <div className="space-y-2">
        {messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>
    </Alert>
  );
}
