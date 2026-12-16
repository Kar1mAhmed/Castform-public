'use client';

import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAgents } from '@/features/agents/hooks/useAgents';
import { EmptyState, ErrorState, Field, Modal, NativeSelect, Spinner } from '@/features/shared/ui';

interface AgentSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAgent: (agentId: string) => void;
  contactNumber: string;
  /** Shows a pending state on the "Start Call" button. */
  isStarting?: boolean;
}

/** Pick the agent that places a single outbound call. */
export default function AgentSelectionModal({
  isOpen,
  onClose,
  onSelectAgent,
  contactNumber,
  isStarting = false,
}: AgentSelectionModalProps) {
  const [selectedAgent, setSelectedAgent] = useState('');
  const { agents, isLoading, error, reload } = useAgents({ enabled: isOpen });

  useEffect(() => {
    if (isOpen) setSelectedAgent('');
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAgent) onSelectAgent(selectedAgent);
  };

  return (
    <Modal
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      dismissible={!isStarting}
      title="Select Agent"
      description={
        <>
          Choose an agent to call <strong>{contactNumber}</strong>.
        </>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isStarting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="agent-selection-form"
            disabled={!selectedAgent || isLoading || isStarting}
          >
            {isStarting && <Spinner size="sm" label={null} className="mr-2 text-current" />}
            {isStarting ? 'Starting Call...' : 'Start Call'}
          </Button>
        </>
      }
    >
      {error ? (
        <ErrorState title="Couldn't load agents" message={error} onRetry={reload} />
      ) : !isLoading && agents.length === 0 ? (
        <EmptyState
          icon={Bot}
          size="compact"
          title="No agents yet"
          description="Create an agent on the Agents page before placing calls."
        />
      ) : (
        <form id="agent-selection-form" onSubmit={handleSubmit}>
          <Field id="call-agent" label="Agent">
            <div className="relative">
              <NativeSelect
                id="call-agent"
                onChange={(e) => setSelectedAgent(e.target.value)}
                value={selectedAgent}
                disabled={isLoading || isStarting}
                required
              >
                <option value="" disabled>
                  {isLoading ? 'Loading agents...' : 'Select an agent'}
                </option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </NativeSelect>
              {isLoading && (
                <Spinner size="sm" className="absolute right-8 top-1/2 -translate-y-1/2" />
              )}
            </div>
          </Field>
        </form>
      )}
    </Modal>
  );
}
