import { DollarSign, MessageSquare, Phone, UserCheck, Users, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { AdminStats } from '../api';
import { formatUsd } from '../lib/format';

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
}) {
  return (
    <Card className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardContent className="flex items-center p-6">
        <Icon className="h-8 w-8 flex-shrink-0 text-primary" aria-hidden="true" />
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminStatsGrid({ stats }: { stats: AdminStats }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard label="Total Users" value={stats.total_users} icon={Users} />
      <StatCard label="Subscribers" value={stats.active_subscribers} icon={UserCheck} />
      <StatCard label="Total Agents" value={stats.total_agents} icon={MessageSquare} />
      <StatCard label="Total Calls" value={stats.total_calls} icon={Phone} />
      <StatCard label="Total Contacts" value={stats.total_contacts} icon={Users} />
      <StatCard label="Total Revenue" value={formatUsd(stats.total_revenue)} icon={DollarSign} />
    </div>
  );
}
