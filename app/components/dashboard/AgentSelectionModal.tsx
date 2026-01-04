'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Agent } from '@/lib/types';
import { Loader2, ChevronDown } from 'lucide-react';
import { useApiClient } from '@/lib/api-client';

interface AgentSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAgent: (agentId: string) => void;
  contactNumber: string;
}

export default function AgentSelectionModal({ isOpen, onClose, onSelectAgent, contactNumber }: AgentSelectionModalProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { get } = useApiClient();

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      get('/api/agents')
        .then(res => res.json() as Promise<Agent[]>)
        .then(data => {
          setAgents(data);
          setIsLoading(false);
        })
        .catch(error => {
          console.error('Failed to fetch agents:', error);
          setIsLoading(false);
        });
    }
  }, [isOpen]);

  const handleSelect = () => {
    if (selectedAgent) {
      onSelectAgent(selectedAgent);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="relative mx-4 w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6 shadow-lg">
        <div className="flex flex-col space-y-1.5 text-center sm:text-left">
          <h2 className="text-lg font-semibold leading-none tracking-tight text-slate-900 dark:text-slate-50">Select Agent</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Choose an agent to call <strong>{contactNumber}</strong>.
          </p>
        </div>
        <div className="grid gap-4 py-4">
          <div className="relative">
            <select
              onChange={(e) => setSelectedAgent(e.target.value)}
              value={selectedAgent}
              disabled={isLoading}
              className="h-10 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 ring-offset-white focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50 dark:ring-offset-slate-950 dark:placeholder:text-slate-400 dark:focus:ring-slate-300"
            >
              <option value="" disabled className="text-slate-500">Select an agent</option>
              {agents.map(agent => (
                <option key={agent.id} value={agent.id} className="text-slate-900 dark:text-slate-50">
                  {agent.name}
                </option>
              ))}
            </select>
            {isLoading ? (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 animate-spin text-slate-500 dark:text-slate-400" />
            ) : (
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 dark:text-slate-400" />
            )}
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSelect} disabled={!selectedAgent || isLoading}>
            Start Call
          </Button>
        </div>
      </div>
    </div>
  );
}
