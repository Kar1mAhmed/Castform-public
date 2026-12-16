'use client';

import { useState } from 'react';
import { Phone } from 'lucide-react';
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
import type { Contact } from '@/lib/types';
import type { CallWithDetails } from '@/features/calls/api';
import { useContactCalls } from '@/features/calls/hooks/useCalls';
import { CallsTable } from '@/features/calls/components/CallsTable';
import { TranscriptDialog } from '@/features/calls/components/TranscriptDialog';
import { ErrorState, LoadingBlock } from '@/features/shared/ui';

interface CallHistoryModalProps {
  show: boolean;
  contact: Contact | null;
  onClose: () => void;
}

export default function CallHistoryModal({ show, contact, onClose }: CallHistoryModalProps) {
  const { calls, isLoading, error, reload } = useContactCalls(show ? contact?.id : null);
  const [transcriptCall, setTranscriptCall] = useState<CallWithDetails | null>(null);

  return (
    <>
      <Dialog open={show} onOpenChange={(open) => !open && onClose()}>
        <DialogContent size="xl" {...(contact ? {} : { 'aria-describedby': undefined })}>
          <DialogHeader>
            <DialogTitle>Call History</DialogTitle>
            {contact && (
              <DialogDescription>
                {contact.name} ({contact.phone_number})
              </DialogDescription>
            )}
          </DialogHeader>
          <DialogBody>
            {isLoading ? (
              <LoadingBlock label="Loading call history..." />
            ) : error ? (
              <ErrorState title="Couldn't load call history" message={error} onRetry={reload} />
            ) : calls.length > 0 ? (
              <CallsTable calls={calls} variant="contact" onViewTranscript={setTranscriptCall} />
            ) : (
              <EmptyState
                icon={Phone}
                size="compact"
                title="No calls found"
                description="This contact hasn't been called yet."
              />
            )}
          </DialogBody>
          <DialogFooter>
            <Button onClick={onClose} variant="outline">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <TranscriptDialog call={transcriptCall} onClose={() => setTranscriptCall(null)} />
    </>
  );
}
