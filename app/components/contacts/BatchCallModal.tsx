'use client';

import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
} from '@/components/ui';
import type { Contact } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import { callsApi, type BatchCallResult } from '@/features/calls/api';
import { getCallerPhoneNumberId } from '@/features/calls/lib/caller-number';
import { BatchCallResults } from '@/features/calls/components/BatchCallResults';
import { useAgents } from '@/features/agents/hooks/useAgents';
import { NativeSelect } from '@/features/shared/ui';

interface BatchCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedContacts: Contact[];
  /** Called when the modal is closed after calls were placed. */
  onBatchCallComplete: () => void;
}

/** A failed request is shown as a result where every contact failed. */
function failedResult(contacts: Contact[], message: string): BatchCallResult {
  return {
    success: false,
    totalContacts: contacts.length,
    successfulCalls: 0,
    failedCalls: contacts.length,
    errors: [message],
    callIds: [],
    contactResults: contacts.map((contact) => ({
      contactId: contact.id,
      contactName: contact.name,
      contactPhone: contact.phone_number,
      success: false,
      error: message,
    })),
  };
}

export default function BatchCallModal({
  isOpen,
  onClose,
  selectedContacts,
  onBatchCallComplete,
}: BatchCallModalProps) {
  const { agents, isLoading: isLoadingAgents, error: agentsError } = useAgents({ enabled: isOpen });
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [result, setResult] = useState<BatchCallResult | null>(null);
  const [error, setError] = useState('');

  // Reset state when the modal opens.
  useEffect(() => {
    if (isOpen) {
      setResult(null);
      setError('');
      setIsCalling(false);
    }
  }, [isOpen]);

  // Preselect the first agent once agents are loaded.
  useEffect(() => {
    if (agents.length > 0 && !selectedAgentId) setSelectedAgentId(agents[0].id);
  }, [agents, selectedAgentId]);

  const handleBatchCall = async () => {
    if (!selectedAgentId) {
      setError('Please select an agent');
      return;
    }
    if (selectedContacts.length === 0) {
      setError('No contacts selected');
      return;
    }

    setIsCalling(true);
    setError('');
    setResult(null);
    try {
      const phoneNumberId = await getCallerPhoneNumberId();
      setResult(
        await callsApi.startBatch({
          agentId: selectedAgentId,
          phoneNumberId,
          contacts: selectedContacts,
        }),
      );
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      setResult(failedResult(selectedContacts, message));
    } finally {
      setIsCalling(false);
    }
  };

  const handleClose = () => {
    if (isCalling) return;
    // Once calls were placed, let the parent clear the selection as well.
    if (result?.successfulCalls) onBatchCallComplete();
    else onClose();
  };

  const count = selectedContacts.length;
  const displayError = error || (agentsError ? 'Failed to load agents' : '');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Batch Call</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-6">
          {!result && (
            <>
              <section className="rounded-lg bg-muted p-4">
                <h3 className="mb-2 text-sm font-medium text-foreground">
                  Selected Contacts ({count})
                </h3>
                <ul className="max-h-32 space-y-1 overflow-y-auto text-sm text-muted-foreground">
                  {selectedContacts.map((contact) => (
                    <li key={contact.id}>
                      {contact.name} - {contact.phone_number}
                    </li>
                  ))}
                </ul>
              </section>

              <Field label="Select Agent">
                <NativeSelect
                  id="batch-agent"
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  disabled={isCalling || isLoadingAgents}
                >
                  <option value="">
                    {isLoadingAgents ? 'Loading agents...' : 'Select an agent...'}
                  </option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </>
          )}

          {displayError && <Alert variant="destructive" title={displayError} />}

          {result && <BatchCallResults result={result} />}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isCalling}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          {!result && (
            <Button
              onClick={handleBatchCall}
              disabled={!selectedAgentId || count === 0}
              loading={isCalling}
            >
              {!isCalling && <Phone className="h-4 w-4" aria-hidden="true" />}
              {isCalling ? 'Initiating Calls...' : `Call ${count} Contact${count !== 1 ? 's' : ''}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
