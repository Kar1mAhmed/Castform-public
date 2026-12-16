import { FileText } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
} from '@/components/ui';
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
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm text-foreground">{children}</dd>
    </div>
  );
}

export function TranscriptDialog({ call, onClose }: TranscriptDialogProps) {
  return (
    <Dialog open={!!call} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="xl" {...(call ? {} : { 'aria-describedby': undefined })}>
        <DialogHeader>
          <DialogTitle>Call Transcript</DialogTitle>
          {call && (
            <DialogDescription>
              {call.call_name} • {formatDateTime(call.created_at)}
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogBody>
          {call?.transcript ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted p-4">
                <div className="mb-3 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span className="font-medium text-foreground">Transcript</span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                  {call.transcript}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t pt-4 md:grid-cols-4">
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
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
