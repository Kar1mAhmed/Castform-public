'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import type { Agent } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import { agentsApi } from '@/features/agents/api';
import { toAgentInput, useAgentForm } from '@/features/agents/hooks/useAgentForm';
import { BehaviorSection } from '@/features/agents/components/form/BehaviorSection';
import {
  ConversationSection,
  IdentitySection,
} from '@/features/agents/components/form/IdentitySection';
import { TechnicalSection, ToolsSection } from '@/features/agents/components/form/TechnicalSection';

interface AgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgentSaved: (agent: Agent) => void;
  /** Agent to edit; omit to create a new one. */
  agent?: Agent | null;
}

const FORM_ID = 'agent-form';

export default function AgentModal({ isOpen, onClose, onAgentSaved, agent }: AgentModalProps) {
  const isEditing = !!agent;
  const { values, setField, setTranscriberProvider, setModelProvider, reset } = useAgentForm();
  const [isSaving, setIsSaving] = useState(false);

  // Reset the form whenever the modal opens or the edited agent changes.
  useEffect(() => {
    if (isOpen) reset(agent);
  }, [isOpen, agent, reset]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const payload = toAgentInput(values);

    try {
      if (agent) {
        await agentsApi.update({ id: agent.id, ...payload });
        // PATCH does not return the agent, so merge the saved fields locally.
        onAgentSaved({ ...agent, ...payload });
      } else {
        onAgentSaved(await agentsApi.create(payload));
      }
      toast.success(`Agent ${isEditing ? 'updated' : 'created'} successfully!`);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'A network error occurred. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent size="xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Agent' : 'Create New Agent'}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-6">
            <IdentitySection values={values} setField={setField} />
            <BehaviorSection values={values} setField={setField} />
            <TechnicalSection
              values={values}
              setField={setField}
              setTranscriberProvider={setTranscriberProvider}
              setModelProvider={setModelProvider}
            />
            <ToolsSection values={values} setField={setField} />
            <ConversationSection values={values} setField={setField} />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} loading={isSaving}>
            {isSaving
              ? `${isEditing ? 'Updating' : 'Creating'} Agent...`
              : isEditing
                ? 'Save Changes'
                : 'Create Agent'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
