'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Clock, Phone, XCircle } from 'lucide-react';
import { useBillingDashboard } from '@/features/billing/hooks/useBilling';
import { StatGrid, type Stat } from '@/features/dashboard/components/StatGrid';
import { CallVolumeChart } from '@/features/dashboard/components/CallVolumeChart';
import { RecentCallsTable } from '@/features/dashboard/components/RecentCallsTable';
import { ErrorState, NativeSelect, PageHeader } from '@/features/shared/ui';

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
          iconClassName: 'h-6 w-6 text-green-500',
        },
        {
          name: 'Failed Calls',
          value: String(data.unbilledFailedCalls),
          icon: XCircle,
          iconClassName: 'h-6 w-6 text-red-500',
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
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="Dashboard"
        description="Welcome back! Here's what's happening with your voice agents."
        actions={
          <>
            <label htmlFor="dashboard-range" className="sr-only">
              Time range
            </label>
            <NativeSelect
              id="dashboard-range"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-auto"
            >
              <option value="1d">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </NativeSelect>
          </>
        }
      />

      {error ? (
        <ErrorState title="Couldn't load your dashboard" message={error} onRetry={reload} />
      ) : (
        <>
          <StatGrid stats={liveStats} isLoading={isLoading} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <CallVolumeChart />

            <section
              aria-labelledby="agent-overview-heading"
              className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <h2
                id="agent-overview-heading"
                className="mb-6 text-lg font-medium text-gray-900 dark:text-gray-100"
              >
                Agent Overview
              </h2>
              <dl className="space-y-6">
                {agentStats.map((stat) => (
                  <div key={stat.name} className="flex items-center justify-between">
                    <dt className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {stat.name}
                    </dt>
                    <dd className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link
                href="/agents"
                className="mt-6 block w-full rounded-lg bg-primary/10 px-4 py-2 text-center text-sm font-medium text-primary transition-colors hover:bg-primary/20"
              >
                Manage Agents
              </Link>
            </section>
          </div>

          <RecentCallsTable calls={data?.recentCalls ?? []} isLoading={isLoading} />
        </>
      )}
    </div>
  );
}
