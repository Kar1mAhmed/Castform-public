import { UserX } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatDate } from '@/features/shared/lib/format';
import type { AdminUser } from '../api';
import { formatUsd, isCancellable } from '../lib/format';

function SubscriptionPlan({ status }: { status: string | null }) {
  if (!status || status === 'inactive') return <Badge variant="secondary">Free Plan</Badge>;
  if (status === 'active') return <Badge variant="success">Pro Plan</Badge>;
  if (status === 'canceled') return <Badge variant="destructive">Canceled</Badge>;
  if (status === 'past_due') return <Badge variant="warning">Past Due</Badge>;
  return <Badge variant="info">{status}</Badge>;
}

interface AdminUsersTableProps {
  users: AdminUser[];
  cancellingUserId: string | null;
  onCancelSubscription: (user: AdminUser) => void;
}

const count = 'text-center text-lg font-semibold text-foreground';

export function AdminUsersTable({
  users,
  cancellingUserId,
  onCancelSubscription,
}: AdminUsersTableProps) {
  if (users.length === 0) {
    return (
      <EmptyState
        size="compact"
        title="No users found matching your search."
        className="m-6 mt-0"
      />
    );
  }

  return (
    <Table bare>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>User</TableHead>
          <TableHead>Subscription</TableHead>
          <TableHead>Subscription End</TableHead>
          <TableHead>Agents</TableHead>
          <TableHead>Calls</TableHead>
          <TableHead>Contacts</TableHead>
          <TableHead>Phone Numbers</TableHead>
          <TableHead>Total Spent</TableHead>
          <TableHead>Joined</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div className="font-medium text-foreground">{user.name}</div>
              <div className="text-sm text-muted-foreground">{user.email}</div>
              <div className="font-mono text-xs text-muted-foreground/80">{user.id}</div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col items-start gap-1">
                <SubscriptionPlan status={user.subscription_status} />
                {user.can_make_calls ? (
                  <Badge variant="success">Can Call</Badge>
                ) : (
                  <Badge variant="destructive">No Calls</Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {user.subscription_end ? formatDate(user.subscription_end) : 'N/A'}
            </TableCell>
            <TableCell className={count}>{user.agent_count}</TableCell>
            <TableCell className={count}>{user.call_count}</TableCell>
            <TableCell className={count}>{user.contact_count}</TableCell>
            <TableCell className={count}>{user.phone_number_count}</TableCell>
            <TableCell className="font-semibold text-success">
              {formatUsd(user.total_call_cost)}
            </TableCell>
            <TableCell className="text-muted-foreground">{formatDate(user.created_at)}</TableCell>
            <TableCell>
              {isCancellable(user.subscription_status) ? (
                <Button
                  onClick={() => onCancelSubscription(user)}
                  loading={cancellingUserId === user.id}
                  variant="destructive"
                  size="sm"
                  className="text-xs"
                >
                  {cancellingUserId !== user.id && <UserX className="h-3 w-3" aria-hidden="true" />}
                  {cancellingUserId === user.id ? 'Cancelling...' : 'Cancel Sub'}
                </Button>
              ) : user.subscription_status === 'canceled' ? (
                <span className="text-xs text-muted-foreground">Cancelled</span>
              ) : !user.subscription_status || user.subscription_status === 'inactive' ? (
                <span className="text-xs text-muted-foreground">No subscription</span>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
