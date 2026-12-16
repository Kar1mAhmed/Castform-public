import { BrainCircuit, Ear, Edit, Mic, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Agent } from '@/lib/types';

interface AgentCardProps {
  agent: Agent;
  onEdit: (agent: Agent) => void;
  onDelete: (agent: Agent) => void;
}

export function AgentCard({ agent, onEdit, onDelete }: AgentCardProps) {
  return (
    <article className="group relative flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800">
      <div className="flex-grow pr-16">
        <h2 className="truncate text-lg font-semibold text-gray-900 dark:text-gray-100">
          {agent.name}
        </h2>
        <p className="mt-2 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
          {agent.description || 'No description provided.'}
        </p>
      </div>
      <dl className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-gray-200 pt-4 text-xs text-gray-600 dark:border-gray-700 dark:text-gray-300">
        <div className="flex items-center gap-1.5">
          <dt>
            <BrainCircuit size={14} className="text-purple-500" aria-label="Model" />
          </dt>
          <dd>{agent.model_provider}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Mic size={14} className="text-emerald-500" aria-label="Voice" />
          </dt>
          <dd>{agent.voice_provider}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt>
            <Ear size={14} className="text-blue-500" aria-label="Transcriber" />
          </dt>
          <dd>{agent.transcriber_provider}</dd>
        </div>
      </dl>
      {/* Visible on hover and whenever a button has keyboard focus. */}
      <div className="absolute right-3 top-3 flex gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full"
          onClick={() => onEdit(agent)}
          aria-label={`Edit ${agent.name}`}
          title="Edit agent"
        >
          <Edit className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full text-red-500 hover:text-red-600"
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
