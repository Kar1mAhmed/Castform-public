import { Clock, DollarSign, Phone, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui';
import { formatDollars, formatDuration } from '@/features/shared/lib/format';
import type { CallWithDetails } from '../api';

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="flex items-center p-6">
      <div className="flex-1">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </div>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
    </Card>
  );
}

/** Totals across all calls. */
export function CallStats({ calls }: { calls: CallWithDetails[] }) {
  const totalDuration = calls.reduce((sum, call) => sum + (call.duration || 0), 0);
  const totalCost = calls.reduce((sum, call) => sum + (call.cost || 0), 0);

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
      <StatCard label="Total Calls" value={String(calls.length)} icon={Phone} />
      <StatCard label="Total Duration" value={formatDuration(totalDuration)} icon={Clock} />
      <StatCard label="Total Cost" value={formatDollars(totalCost)} icon={DollarSign} />
    </div>
  );
}
