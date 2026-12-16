'use client';

import { useMemo, useState } from 'react';
import { Phone, RotateCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { CallWithDetails } from '@/features/calls/api';
import { useCalls } from '@/features/calls/hooks/useCalls';
import { CallStats } from '@/features/calls/components/CallStats';
import { CallsTable } from '@/features/calls/components/CallsTable';
import { TranscriptDialog } from '@/features/calls/components/TranscriptDialog';
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Skeleton } from '@/features/shared/ui';

function matchesSearch(call: CallWithDetails, term: string) {
  const search = term.toLowerCase();
  return [call.contact_name, call.contact_phone, call.agent_name, call.call_name].some((value) =>
    value?.toLowerCase().includes(search),
  );
}

export default function CallsPage() {
  const { calls, isLoading, error, reload } = useCalls();
  const [searchTerm, setSearchTerm] = useState('');
  const [transcriptCall, setTranscriptCall] = useState<CallWithDetails | null>(null);

  const filteredCalls = useMemo(
    () => (searchTerm ? calls.filter((call) => matchesSearch(call, searchTerm)) : calls),
    [calls, searchTerm],
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader title="Call History" description="View all your call records and details" />

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <label htmlFor="call-search" className="sr-only">
            Search calls
          </label>
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <Input
            id="call-search"
            type="search"
            placeholder="Search calls by contact name, phone, or agent..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => void reload()} variant="outline" disabled={isLoading}>
          <RotateCw
            className={`h-4 w-4 sm:mr-2 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Refresh</span>
          <span className="sr-only sm:hidden">Refresh calls</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        !error && <CallStats calls={calls} />
      )}

      <section
        aria-label="Calls"
        className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800"
      >
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : error ? (
          <ErrorState title="Couldn't load your calls" message={error} onRetry={reload} />
        ) : filteredCalls.length > 0 ? (
          <CallsTable calls={filteredCalls} onViewTranscript={setTranscriptCall} />
        ) : (
          <EmptyState
            icon={Phone}
            title="No calls found"
            description={
              searchTerm
                ? 'No calls match your search criteria.'
                : "You haven't made any calls yet."
            }
          />
        )}
      </section>

      <TranscriptDialog call={transcriptCall} onClose={() => setTranscriptCall(null)} />
    </div>
  );
}
