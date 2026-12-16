import {
  AlertTriangle,
  Calendar,
  DollarSign,
  Phone,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
    <Card className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-gray-600 dark:text-gray-400" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
        <p className="text-xs text-gray-600 dark:text-gray-400">{caption}</p>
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
    <Card className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <CardTitle className="text-gray-900 dark:text-gray-100">Usage Details</CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Detailed breakdown of your current usage
        </p>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-700/30"
            >
              <dt className="text-sm font-medium text-gray-900 dark:text-gray-100">{item.label}</dt>
              <dd className="text-2xl font-bold text-gray-900 dark:text-gray-100">{item.value}</dd>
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
    <Card role="alert" className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-600" aria-hidden="true" />
          <CardTitle className="text-red-800 dark:text-red-200">Action Required</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {messages.map((message) => (
          <p key={message} className="text-red-700 dark:text-red-300">
            {message}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}
