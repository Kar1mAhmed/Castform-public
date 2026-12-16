'use client';

import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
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
  Field,
  Spinner,
} from '@/components/ui';
import { useAgents } from '@/features/agents/hooks/useAgents';
import { ErrorState, NativeSelect } from '@/features/shared/ui';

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
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isStarting && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select Agent</DialogTitle>
          <DialogDescription>
            Choose an agent to call <strong className="text-foreground">{contactNumber}</strong>.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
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
              <Field
                label="Agent"
                labelAction={
                  isLoading ? <Spinner size="sm" className="text-muted-foreground" /> : undefined
                }
              >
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
              </Field>
            </form>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isStarting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="agent-selection-form"
            disabled={!selectedAgent || isLoading}
            loading={isStarting}
          >
            {isStarting ? 'Starting Call...' : 'Start Call'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
