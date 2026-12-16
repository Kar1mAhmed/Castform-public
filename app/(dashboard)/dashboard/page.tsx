'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Clock, Phone, XCircle } from 'lucide-react';
import { useBillingDashboard } from '@/features/billing/hooks/useBilling';
import { StatGrid, type Stat } from '@/features/dashboard/components/StatGrid';
import { CallVolumeChart } from '@/features/dashboard/components/CallVolumeChart';
import { RecentCallsTable } from '@/features/dashboard/components/RecentCallsTable';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { ErrorState } from '@/features/shared/ui';

export const runtime = 'edge';

export default function DashboardPage() {
  const { data, isLoading, error, reload } = useBillingDashboard();
  const [timeRange, setTimeRange] = useState('7d');

  const liveStats: Stat[] = data
    ? [
        { name: 'Calls', value: String(data.unbilledCallCount), icon: Phone },
        { name: 'Minutes', value: String(data.unbilledTotalMinutes), icon: Clock },
        {
          name: 'Successful Calls',
          value: String(data.unbilledSuccessfulCalls),
          icon: CheckCircle,
          iconClassName: 'text-success',
        },
        {
          name: 'Failed Calls',
          value: String(data.unbilledFailedCalls),
          icon: XCircle,
          iconClassName: 'text-destructive',
        },
      ]
    : [];

  const agentStats = data
    ? [
        { name: 'Total Calls', value: String(data.totalCallCount ?? 0) },
        { name: 'Successful Calls', value: String(data.totalSuccessfulCalls ?? 0) },
        {
          name: 'Success Rate',
          value: data.totalCallCount
            ? `${Math.round((data.totalSuccessfulCalls / data.totalCallCount) * 100)}%`
            : '0%',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Welcome back! Here's what's happening with your voice agents."
        actions={
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger id="dashboard-range" aria-label="Time range" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Last 24 hours</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {error ? (
        <ErrorState title="Couldn't load your dashboard" message={error} onRetry={reload} />
      ) : (
        <>
          <StatGrid stats={liveStats} isLoading={isLoading} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <CallVolumeChart />

            <Card aria-labelledby="agent-overview-heading" role="region">
              <CardHeader>
                <CardTitle id="agent-overview-heading" className="text-lg">
                  Agent Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-6">
                  {agentStats.map((stat) => (
                    <div key={stat.name} className="flex items-center justify-between">
                      <dt className="text-sm font-medium text-muted-foreground">{stat.name}</dt>
                      <dd className="text-lg font-bold text-foreground">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
                <Button asChild variant="secondary" className="mt-6 w-full">
                  <Link href="/agents">Manage Agents</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <RecentCallsTable calls={data?.recentCalls ?? []} isLoading={isLoading} />
        </>
      )}
    </div>
  );
}
