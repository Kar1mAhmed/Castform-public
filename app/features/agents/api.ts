import { apiRequest } from '@/lib/api-client';
import type { Agent } from '@/lib/types';

/** Fields the agent form sends to `POST /api/agents` and `PATCH /api/agents`. */
export interface AgentInput {
  name: string;
  description: string;
  agent_goal: string;
  website_url: string;
  website_summary: string;
  tone: string;
  pacing: string;
  tool: string;
  transcriber_provider: string;
  transcriber_model: string;
  model_provider: string;
  model_name: string;
  voice_provider: string;
  voice_id: string;
  language: string;
  first_message: string;
}

export interface AgentUpdateInput extends AgentInput {
  id: string;
}

interface CreateAgentResponse {
  success: boolean;
  agent: Agent;
}

interface SummarizeResponse {
  summary: string;
}

export const agentsApi = {
  /** `GET /api/agents` */
  list: () => apiRequest<Agent[]>('/api/agents', { errorMessage: 'Failed to fetch agents' }),

  /** `POST /api/agents` — returns the created agent. */
  create: async (input: AgentInput): Promise<Agent> => {
    const result = await apiRequest<CreateAgentResponse>('/api/agents', {
      method: 'POST',
      json: input,
      errorMessage: 'An unknown error occurred while creating the agent.',
    });
    return result.agent;
  },

  /** `PATCH /api/agents` */
  update: (input: AgentUpdateInput) =>
    apiRequest<unknown>('/api/agents', {
      method: 'PATCH',
      json: input,
      errorMessage: 'An unknown error occurred while updating the agent.',
    }),

  /** `DELETE /api/agents?id=` */
  remove: (id: string) =>
    apiRequest<unknown>(`/api/agents?id=${id}`, {
      method: 'DELETE',
      errorMessage: 'Failed to delete agent',
    }),

  /** `POST /api/summarize` — summarise a website for the agent knowledge field. */
  summarizeWebsite: async (url: string): Promise<string> => {
    const result = await apiRequest<SummarizeResponse>('/api/summarize', {
      method: 'POST',
      json: { url },
      errorMessage: 'Failed to summarize website.',
    });
    return result.summary;
  },
};
