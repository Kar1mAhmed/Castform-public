import Link from 'next/link';
import { Phone } from 'lucide-react';
import { EmptyState, ListSkeleton, StatusPill } from '@/features/shared/ui';
import { formatDateTime } from '@/features/shared/lib/format';
import type { BillingDashboardData } from '@/features/billing/api';

type RecentCall = BillingDashboardData['recentCalls'][number];

const th =
  'px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';

export function RecentCallsTable({
  calls,
  isLoading,
}: {
  calls: RecentCall[];
  isLoading: boolean;
}) {
  return (
    <section
      aria-labelledby="recent-calls-heading"
      className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
    >
      <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-700">
        <h2
          id="recent-calls-heading"
          className="text-lg font-medium text-gray-900 dark:text-gray-100"
        >
          Recent Calls
        </h2>
        <Link href="/calls" className="text-sm text-primary hover:underline">
          View all
        </Link>
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : calls.length === 0 ? (
        <EmptyState
          icon={Phone}
          size="compact"
          title="No calls yet"
          description="Calls you place will show up here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th scope="col" className={th}>
                  Contact
                </th>
                <th scope="col" className={th}>
                  Status
                </th>
                <th scope="col" className={th}>
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
              {calls.map((call) => (
                <tr key={call.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {call.call_name}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <StatusPill tone={call.status === 'completed' ? 'success' : 'danger'}>
                      {call.status}
                    </StatusPill>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {formatDateTime(call.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
