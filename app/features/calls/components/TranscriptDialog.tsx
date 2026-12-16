import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, Modal } from '@/features/shared/ui';
import {
  formatDateTime,
  formatDollars,
  formatDuration,
  humanize,
} from '@/features/shared/lib/format';
import type { CallWithDetails } from '../api';
import { CallStatusBadge } from './CallStatusBadge';

interface TranscriptDialogProps {
  call: CallWithDetails | null;
  onClose: () => void;
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900 dark:text-gray-100">{children}</dd>
    </div>
  );
}

export function TranscriptDialog({ call, onClose }: TranscriptDialogProps) {
  return (
    <Modal
      open={!!call}
      onOpenChange={(open) => !open && onClose()}
      size="xl"
      title="Call Transcript"
      description={call ? `${call.call_name} • ${formatDateTime(call.created_at)}` : undefined}
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {call?.transcript ? (
        <div className="space-y-4">
          <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900">
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
              <span className="font-medium text-gray-900 dark:text-gray-100">Transcript</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {call.transcript}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-4 md:grid-cols-4 dark:border-gray-700">
            <Detail label="Duration">{formatDuration(call.duration)}</Detail>
            <Detail label="Cost">{formatDollars(call.cost)}</Detail>
            <Detail label="Status">
              <CallStatusBadge status={call.status} />
            </Detail>
            <Detail label="End Reason">{humanize(call.end_reason)}</Detail>
          </dl>
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          size="compact"
          title="No transcript available"
          description="This call doesn't have a transcript yet."
        />
      )}
    </Modal>
  );
}
