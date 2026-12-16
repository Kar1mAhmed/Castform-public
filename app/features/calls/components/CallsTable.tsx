'use client';

import { Download, FileText, User } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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

const th =
  'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400';
const td = 'whitespace-nowrap px-4 py-4 text-sm text-gray-900 dark:text-gray-100';

async function handleDownload(call: CallWithDetails) {
  try {
    await downloadCallRecording(call);
  } catch (error) {
    toast.error(getErrorMessage(error, 'Failed to download recording'));
  }
}

export function CallsTable({ calls, variant = 'all', onViewTranscript }: CallsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-700/50">
          <tr>
            <th scope="col" className={th}>
              {variant === 'all' ? 'Contact' : 'Call Name'}
            </th>
            <th scope="col" className={th}>
              Agent
            </th>
            <th scope="col" className={th}>
              {variant === 'all' ? 'Start Time' : 'Date & Time'}
            </th>
            <th scope="col" className={th}>
              Duration
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={`${th} hidden lg:table-cell`}>
              End Reason
            </th>
            <th scope="col" className={th}>
              Cost
            </th>
            <th scope="col" className={`${th} text-right`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
          {calls.map((call) => (
            <tr key={call.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <td className={td}>
                {variant === 'all' ? (
                  <div className="flex items-center">
                    <div className="hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:flex">
                      <User className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <div className="sm:ml-4">
                      <div className="font-medium">{call.contact_name}</div>
                      <div className="text-gray-500 dark:text-gray-400">{call.contact_phone}</div>
                    </div>
                  </div>
                ) : (
                  <span className="font-medium">{call.call_name}</span>
                )}
              </td>
              <td className={td}>{call.agent_name}</td>
              <td className={td}>{formatDateTime(call.created_at)}</td>
              <td className={td}>{formatDuration(call.duration)}</td>
              <td className={td}>
                <CallStatusBadge status={call.status} />
              </td>
              <td className={`${td} hidden lg:table-cell`}>{humanize(call.end_reason)}</td>
              <td className={td}>{formatDollars(call.cost)}</td>
              <td className={`${td} text-right`}>
                <div className="flex justify-end gap-2">
                  <Button
                    onClick={() => onViewTranscript(call)}
                    variant="outline"
                    size="sm"
                    disabled={!call.transcript}
                    title={call.transcript ? 'View transcript' : 'No transcript available'}
                    aria-label={`View transcript of ${call.call_name}`}
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    onClick={() => void handleDownload(call)}
                    variant="outline"
                    size="sm"
                    disabled={!call.recording_url}
                    title={call.recording_url ? 'Download recording' : 'No recording available'}
                    aria-label={`Download recording of ${call.call_name}`}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
