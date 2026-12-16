'use client';

import { useState } from 'react';
import { Bot, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import AgentModal from '@/components/agents/AgentModal';
import type { Agent } from '@/lib/types';
import { getErrorMessage } from '@/lib/api-client';
import { useAgents } from '@/features/agents/hooks/useAgents';
import { AgentCard } from '@/features/agents/components/AgentCard';
import {
  CardGridSkeleton,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
} from '@/features/shared/ui';

export default function AgentsPage() {
  const { agents, isLoading, error, reload, upsertAgent, deleteAgent } = useAgents();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => {
    setEditingAgent(null);
    setIsFormOpen(true);
  };

  const openEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingAgent(null);
  };

  const confirmDelete = async () => {
    if (!agentToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAgent(agentToDelete.id);
      toast.success(`"${agentToDelete.name}" deleted`);
      setAgentToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete agent'));
    } finally {
      setIsDeleting(false);
    }
  };

  const createButton = (
    <Button onClick={openCreate}>
      <PlusCircle className="mr-2 h-5 w-5" aria-hidden="true" />
      Create New Agent
    </Button>
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Your AI Agents"
        description="Create and configure the voice agents that place and answer your calls."
        actions={createButton}
      />

      {isLoading ? (
        <CardGridSkeleton />
      ) : error ? (
        <ErrorState title="Couldn't load your agents" message={error} onRetry={reload} />
      ) : agents.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="Your agent roster is empty"
          description='Click "Create New Agent" to assemble your first AI assistant.'
          action={createButton}
          className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} onEdit={openEdit} onDelete={setAgentToDelete} />
          ))}
        </div>
      )}

      <AgentModal
        isOpen={isFormOpen}
        onClose={closeForm}
        onAgentSaved={upsertAgent}
        agent={editingAgent}
      />

      <ConfirmDialog
        open={!!agentToDelete}
        onOpenChange={(open) => !open && setAgentToDelete(null)}
        title={`Delete "${agentToDelete?.name ?? ''}"?`}
        description="This action is irreversible. The agent will be permanently deleted from Vapi and our database."
        confirmText="Delete Agent"
        loading={isDeleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
