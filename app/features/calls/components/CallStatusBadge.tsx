import { StatusPill, type StatusTone } from '@/features/shared/ui';

const TONES: Record<string, StatusTone> = {
  completed: 'success',
  'in-progress': 'info',
  'customer-busy': 'danger',
};

export function CallStatusBadge({ status }: { status?: string }) {
  return (
    <StatusPill tone={(status && TONES[status]) || 'neutral'}>
      {status === 'customer-busy' ? 'Customer Busy' : status || 'Unknown'}
    </StatusPill>
  );
}
