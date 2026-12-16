'use client';

import { useState } from 'react';
import { Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Contact } from '@/lib/types';
import type { CallWithDetails } from '@/features/calls/api';
import { useContactCalls } from '@/features/calls/hooks/useCalls';
import { CallsTable } from '@/features/calls/components/CallsTable';
import { TranscriptDialog } from '@/features/calls/components/TranscriptDialog';
import { EmptyState, ErrorState, LoadingBlock, Modal } from '@/features/shared/ui';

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
      <Modal
        open={show}
        onOpenChange={(open) => !open && onClose()}
        size="xl"
        title="Call History"
        description={contact ? `${contact.name} (${contact.phone_number})` : undefined}
        footer={
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        }
      >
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
      </Modal>
      <TranscriptDialog call={transcriptCall} onClose={() => setTranscriptCall(null)} />
    </>
  );
}
