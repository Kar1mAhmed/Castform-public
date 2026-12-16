import { Bot } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemWithDescription,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Agent } from '@/lib/types';
import { EmptyState, Spinner } from '@/features/shared/ui';

const NO_AGENT = 'none';

interface InboundAgentCardProps {
  agents: Agent[];
  inboundAgentId?: string;
  isUpdating: boolean;
  onAssign: (agentId: string | null) => void;
}

/** Choose which agent answers incoming calls on the connected number. */
export function InboundAgentCard({
  agents,
  inboundAgentId,
  isUpdating,
  onAssign,
}: InboundAgentCardProps) {
  const selectedAgent = agents.find((agent) => agent.id === inboundAgentId);

  return (
    <Card className="border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Bot className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl text-gray-900 dark:text-gray-100">
              Inbound Call Agent
            </CardTitle>
            <CardDescription>Choose which agent handles incoming calls</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {agents.length === 0 ? (
          <EmptyState
            icon={Bot}
            size="compact"
            title="No agents available"
            description="Create an agent first to handle inbound calls"
          />
        ) : (
          <>
            <label
              id="inbound-agent-label"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Select Agent for Inbound Calls
            </label>
            <Select
              value={inboundAgentId || ''}
              onValueChange={(value: string) => onAssign(value === NO_AGENT ? null : value)}
              disabled={isUpdating}
            >
              <SelectTrigger className="w-full text-left" aria-labelledby="inbound-agent-label">
                <SelectValue placeholder="Choose an agent...">
                  {selectedAgent ? (
                    <span className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-gray-500" aria-hidden="true" />
                      {selectedAgent.name}
                    </span>
                  ) : (
                    <span className="text-gray-500">No agent assigned</span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_AGENT}>No agent assigned</SelectItem>
                {agents.map((agent) => (
                  <SelectItemWithDescription
                    key={agent.id}
                    value={agent.id}
                    description={agent.description}
                  >
                    {agent.name}
                  </SelectItemWithDescription>
                ))}
              </SelectContent>
            </Select>

            {isUpdating ? (
              <p
                className="flex items-center gap-2 pt-2 text-sm text-gray-500 dark:text-gray-400"
                role="status"
              >
                <Spinner size="sm" label={null} />
                Updating agent...
              </p>
            ) : (
              !selectedAgent && (
                <p className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-center text-sm text-gray-500 dark:border-gray-600 dark:bg-gray-700/50 dark:text-gray-400">
                  No agent is currently assigned to handle inbound calls.
                </p>
              )
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
