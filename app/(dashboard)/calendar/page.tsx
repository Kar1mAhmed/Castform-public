import CalendarConnectionStatus from '@/components/dashboard/CalendarConnectionStatus';
import { PageHeader } from '@/components/ui';

export const runtime = 'edge';

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar Connections"
        description="Connect your calendar to integrate with your AI agents."
      />
      <CalendarConnectionStatus />
    </div>
  );
}
