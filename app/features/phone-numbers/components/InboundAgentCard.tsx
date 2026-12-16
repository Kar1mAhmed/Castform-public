import { Bot } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectItemWithDescription,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@/components/ui';
import type { Agent } from '@/lib/types';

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
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary-soft p-2">
            <Bot className="h-6 w-6 text-primary" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl">Inbound Call Agent</CardTitle>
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
            <Label id="inbound-agent-label" className="block">
              Select Agent for Inbound Calls
            </Label>
            <Select
              value={inboundAgentId || ''}
              onValueChange={(value: string) => onAssign(value === NO_AGENT ? null : value)}
              disabled={isUpdating}
            >
              <SelectTrigger className="w-full text-left" aria-labelledby="inbound-agent-label">
                <SelectValue placeholder="Choose an agent...">
                  {selectedAgent ? (
                    <span className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {selectedAgent.name}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">No agent assigned</span>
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
                className="flex items-center gap-2 pt-2 text-sm text-muted-foreground"
                role="status"
              >
                <Spinner size="sm" label={null} />
                Updating agent...
              </p>
            ) : (
              !selectedAgent && (
                <p className="rounded-lg bg-muted/60 p-3 text-center text-sm text-muted-foreground">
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
