import { UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Spinner, StatusPill } from '@/features/shared/ui';
import { formatDate } from '@/features/shared/lib/format';
import type { AdminUser } from '../api';
import { formatUsd, isCancellable } from '../lib/format';

function SubscriptionPlan({ status }: { status: string | null }) {
  if (!status || status === 'inactive') return <StatusPill>Free Plan</StatusPill>;
  if (status === 'active') return <StatusPill tone="success">Pro Plan</StatusPill>;
  if (status === 'canceled') return <StatusPill tone="danger">Canceled</StatusPill>;
  if (status === 'past_due') return <StatusPill tone="warning">Past Due</StatusPill>;
  return <StatusPill tone="info">{status}</StatusPill>;
}

interface AdminUsersTableProps {
  users: AdminUser[];
  cancellingUserId: string | null;
  onCancelSubscription: (user: AdminUser) => void;
}

const th = 'px-4 py-3 text-left font-medium text-gray-900 dark:text-white';
const count = 'px-4 py-3 text-center text-lg font-semibold text-gray-900 dark:text-white';

export function AdminUsersTable({
  users,
  cancellingUserId,
  onCancelSubscription,
}: AdminUsersTableProps) {
  if (users.length === 0) {
    return <EmptyState size="compact" title="No users found matching your search." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 dark:border-gray-700">
            <th scope="col" className={th}>
              User
            </th>
            <th scope="col" className={th}>
              Subscription
            </th>
            <th scope="col" className={th}>
              Subscription End
            </th>
            <th scope="col" className={th}>
              Agents
            </th>
            <th scope="col" className={th}>
              Calls
            </th>
            <th scope="col" className={th}>
              Contacts
            </th>
            <th scope="col" className={th}>
              Phone Numbers
            </th>
            <th scope="col" className={th}>
              Total Spent
            </th>
            <th scope="col" className={th}>
              Joined
            </th>
            <th scope="col" className={th}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.id}
              className="border-b border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700"
            >
              <td className="px-4 py-3">
                <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                <div className="font-mono text-xs text-gray-400 dark:text-gray-500">{user.id}</div>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col items-start gap-1">
                  <SubscriptionPlan status={user.subscription_status} />
                  {user.can_make_calls ? (
                    <StatusPill tone="success">Can Call</StatusPill>
                  ) : (
                    <StatusPill tone="danger">No Calls</StatusPill>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                {user.subscription_end ? formatDate(user.subscription_end) : 'N/A'}
              </td>
              <td className={count}>{user.agent_count}</td>
              <td className={count}>{user.call_count}</td>
              <td className={count}>{user.contact_count}</td>
              <td className={count}>{user.phone_number_count}</td>
              <td className="px-4 py-3 font-semibold text-green-600 dark:text-green-400">
                {formatUsd(user.total_call_cost)}
              </td>
              <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                {formatDate(user.created_at)}
              </td>
              <td className="px-4 py-3">
                {isCancellable(user.subscription_status) ? (
                  <Button
                    onClick={() => onCancelSubscription(user)}
                    disabled={cancellingUserId === user.id}
                    variant="destructive"
                    size="sm"
                    className="text-xs"
                  >
                    {cancellingUserId === user.id ? (
                      <Spinner size="sm" label={null} className="mr-1 text-current" />
                    ) : (
                      <UserX className="mr-1 h-3 w-3" aria-hidden="true" />
                    )}
                    {cancellingUserId === user.id ? 'Cancelling...' : 'Cancel Sub'}
                  </Button>
                ) : user.subscription_status === 'canceled' ? (
                  <span className="text-xs text-gray-500 dark:text-gray-400">Cancelled</span>
                ) : !user.subscription_status || user.subscription_status === 'inactive' ? (
                  <span className="text-xs text-gray-500 dark:text-gray-400">No subscription</span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
