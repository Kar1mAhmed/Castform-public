import { Badge, type BadgeProps } from '@/components/ui';

const VARIANTS: Record<string, BadgeProps['variant']> = {
  completed: 'success',
  'in-progress': 'info',
  'customer-busy': 'destructive',
};

export function CallStatusBadge({ status }: { status?: string }) {
  return (
    <Badge variant={(status && VARIANTS[status]) || 'secondary'}>
      {status === 'customer-busy' ? 'Customer Busy' : status || 'Unknown'}
    </Badge>
  );
}
