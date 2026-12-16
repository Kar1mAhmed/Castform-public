'use client';

import { Download, FileText, User } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api-client';
import {
  formatDateTime,
  formatDollars,
  formatDuration,
  humanize,
} from '@/features/shared/lib/format';
import type { CallWithDetails } from '../api';
import { downloadCallRecording } from '../lib/recording';
import { CallStatusBadge } from './CallStatusBadge';

interface CallsTableProps {
  calls: CallWithDetails[];
  /** `all`: contact column (calls page). `contact`: call name column (one contact's history). */
  variant?: 'all' | 'contact';
  onViewTranscript: (call: CallWithDetails) => void;
}

const td = 'whitespace-nowrap';

async function handleDownload(call: CallWithDetails) {
  try {
    await downloadCallRecording(call);
  } catch (error) {
    toast.error(getErrorMessage(error, 'Failed to download recording'));
  }
}

export function CallsTable({ calls, variant = 'all', onViewTranscript }: CallsTableProps) {
  return (
    <Table bare>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>{variant === 'all' ? 'Contact' : 'Call Name'}</TableHead>
          <TableHead>Agent</TableHead>
          <TableHead>{variant === 'all' ? 'Start Time' : 'Date & Time'}</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">End Reason</TableHead>
          <TableHead>Cost</TableHead>
          <TableHead className="text-right">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {calls.map((call) => (
          <TableRow key={call.id}>
            <TableCell className={td}>
              {variant === 'all' ? (
                <div className="flex items-center">
                  <div className="hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft sm:flex">
                    <User className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                  <div className="sm:ml-4">
                    <div className="font-medium">{call.contact_name}</div>
                    <div className="text-muted-foreground">{call.contact_phone}</div>
                  </div>
                </div>
              ) : (
                <span className="font-medium">{call.call_name}</span>
              )}
            </TableCell>
            <TableCell className={td}>{call.agent_name}</TableCell>
            <TableCell className={td}>{formatDateTime(call.created_at)}</TableCell>
            <TableCell className={td}>{formatDuration(call.duration)}</TableCell>
            <TableCell className={td}>
              <CallStatusBadge status={call.status} />
            </TableCell>
            <TableCell className={`${td} hidden lg:table-cell`}>
              {humanize(call.end_reason)}
            </TableCell>
            <TableCell className={td}>{formatDollars(call.cost)}</TableCell>
            <TableCell className={`${td} text-right`}>
              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => onViewTranscript(call)}
                  variant="outline"
                  size="icon-sm"
                  disabled={!call.transcript}
                  title={call.transcript ? 'View transcript' : 'No transcript available'}
                  aria-label={`View transcript of ${call.call_name}`}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  onClick={() => void handleDownload(call)}
                  variant="outline"
                  size="icon-sm"
                  disabled={!call.recording_url}
                  title={call.recording_url ? 'Download recording' : 'No recording available'}
                  aria-label={`Download recording of ${call.call_name}`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
