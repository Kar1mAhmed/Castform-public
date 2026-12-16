'use client';

import { useCallback } from 'react';
import { useResource } from '@/hooks/useResource';
import type { Agent } from '@/lib/types';
import { agentsApi } from '../api';

const EMPTY: Agent[] = [];

/** Load the agents of the active account. */
export function useAgents({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, error, isLoading, reload, setData } = useResource(agentsApi.list, {
    enabled,
    initialData: EMPTY,
  });

  /** Insert a newly created agent at the top, or replace an edited one. */
  const upsertAgent = useCallback(
    (agent: Agent) =>
      setData((prev = EMPTY) =>
        prev.some((a) => a.id === agent.id)
          ? prev.map((a) => (a.id === agent.id ? agent : a))
          : [agent, ...prev],
      ),
    [setData],
  );

  /** Delete an agent on the server, then drop it from the list. */
  const deleteAgent = useCallback(
    async (agentId: string) => {
      await agentsApi.remove(agentId);
      setData((prev = EMPTY) => prev.filter((a) => a.id !== agentId));
    },
    [setData],
  );

  return { agents: data ?? EMPTY, error, isLoading, reload, upsertAgent, deleteAgent };
}
