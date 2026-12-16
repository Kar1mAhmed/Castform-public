import { DollarSign, MessageSquare, Phone, UserCheck, Users, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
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
    <Card>
      <CardContent className="flex items-center p-6">
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="ml-4">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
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
