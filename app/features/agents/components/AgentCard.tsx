import { BrainCircuit, Ear, Edit, Mic, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import type { Agent } from '@/lib/types';

interface AgentCardProps {
  agent: Agent;
  onEdit: (agent: Agent) => void;
  onDelete: (agent: Agent) => void;
}

export function AgentCard({ agent, onEdit, onDelete }: AgentCardProps) {
  return (
    <article className="group relative flex flex-col rounded-xl border bg-card p-6 text-card-foreground shadow-xs transition-shadow hover:shadow-md">
      <div className="flex-grow pr-16">
        <h2 className="truncate text-lg font-semibold">{agent.name}</h2>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
          {agent.description || 'No description provided.'}
        </p>
      </div>
      <dl className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <dt>
            <BrainCircuit size={14} className="text-primary" aria-label="Model" />
          </dt>
          <dd>{agent.model_provider}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Mic size={14} className="text-primary" aria-label="Voice" />
          </dt>
          <dd>{agent.voice_provider}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Ear size={14} className="text-primary" aria-label="Transcriber" />
          </dt>
          <dd>{agent.transcriber_provider}</dd>
        </div>
      </dl>
      {/* Visible on hover and whenever a button has keyboard focus. */}
      <div className="absolute right-3 top-3 flex gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          onClick={() => onEdit(agent)}
          aria-label={`Edit ${agent.name}`}
          title="Edit agent"
        >
          <Edit className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onDelete(agent)}
          aria-label={`Delete ${agent.name}`}
          title="Delete agent"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
