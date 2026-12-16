'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Contact } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import { callsApi, type BatchCallResult } from '@/features/calls/api';
import { getCallerPhoneNumberId } from '@/features/calls/lib/caller-number';
import { BatchCallResults } from '@/features/calls/components/BatchCallResults';
import { useAgents } from '@/features/agents/hooks/useAgents';
import { Field, Modal, NativeSelect, Spinner } from '@/features/shared/ui';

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
    <Modal
      open={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      dismissible={!isCalling}
      title="Batch Call"
      footer={
        <>
          <Button variant="outline" onClick={handleClose} disabled={isCalling}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          {!result && (
            <Button
              onClick={handleBatchCall}
              disabled={isCalling || !selectedAgentId || count === 0}
            >
              {isCalling ? (
                <Spinner size="sm" label={null} className="mr-2 text-current" />
              ) : (
                <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {isCalling ? 'Initiating Calls...' : `Call ${count} Contact${count !== 1 ? 's' : ''}`}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        {!result && (
          <>
            <section className="rounded-lg bg-gray-50 p-4 dark:bg-gray-700">
              <h3 className="mb-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                Selected Contacts ({count})
              </h3>
              <ul className="max-h-32 space-y-1 overflow-y-auto text-sm text-gray-600 dark:text-gray-400">
                {selectedContacts.map((contact) => (
                  <li key={contact.id}>
                    {contact.name} - {contact.phone_number}
                  </li>
                ))}
              </ul>
            </section>

            <Field id="batch-agent" label="Select Agent">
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

        {displayError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-900/20"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" aria-hidden="true" />
            <p className="text-sm text-red-700 dark:text-red-400">{displayError}</p>
          </div>
        )}

        {result && <BatchCallResults result={result} />}
      </div>
    </Modal>
  );
}
