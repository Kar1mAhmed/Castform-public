import { Clock, DollarSign, Phone, type LucideIcon } from 'lucide-react';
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
    <div className="flex items-center rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      </div>
      <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
    </div>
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
