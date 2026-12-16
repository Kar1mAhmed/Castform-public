import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { cn } from '@/lib/utils';

export interface Stat {
  name: string;
  value: string;
  icon: LucideIcon;
  iconClassName?: string;
}

export function StatGrid({ stats, isLoading }: { stats: Stat[]; isLoading: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {isLoading
        ? Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))
        : stats.map(({ name, value, icon: Icon, iconClassName }) => (
            <Card key={name}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{name}</CardTitle>
                <Icon
                  className={cn('h-5 w-5', iconClassName ?? 'text-muted-foreground')}
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{value}</div>
              </CardContent>
            </Card>
          ))}
    </div>
  );
}
