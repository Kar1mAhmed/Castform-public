import Link from 'next/link';
import { Phone } from 'lucide-react';
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { ListSkeleton } from '@/features/shared/ui';
import { formatDateTime } from '@/features/shared/lib/format';
import type { BillingDashboardData } from '@/features/billing/api';

type RecentCall = BillingDashboardData['recentCalls'][number];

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
      className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs"
    >
      <div className="flex items-center justify-between border-b p-6">
        <h2 id="recent-calls-heading" className="text-lg font-bold tracking-tight">
          Recent Calls
        </h2>
        <Link href="/calls" className="text-sm font-medium text-primary hover:underline">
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
          className="m-4"
        />
      ) : (
        <Table bare>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-6">Contact</TableHead>
              <TableHead className="px-6">Status</TableHead>
              <TableHead className="px-6">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {calls.map((call) => (
              <TableRow key={call.id}>
                <TableCell className="whitespace-nowrap px-6 font-medium">
                  {call.call_name}
                </TableCell>
                <TableCell className="whitespace-nowrap px-6">
                  <Badge variant={call.status === 'completed' ? 'success' : 'destructive'}>
                    {call.status}
                  </Badge>
                </TableCell>
                <TableCell className="whitespace-nowrap px-6 text-muted-foreground">
                  {formatDateTime(call.created_at)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
