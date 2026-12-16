'use client';

import { useCallback, useState } from 'react';
import type { Agent } from '@/lib/types';
import type { AgentInput } from '../api';
import {
  DEFAULT_VOICE_ID,
  MODELS,
  TRANSCRIBERS,
  VOICE_PROVIDER,
  VOICES,
  isLanguageCode,
  isModelProvider,
  isTranscriberProvider,
  type LanguageCode,
  type ModelProvider,
  type TranscriberProvider,
} from '../options';

export interface AgentFormValues {
  name: string;
  description: string;
  agentGoal: string;
  websiteUrl: string;
  websiteSummary: string;
  tone: string;
  pacing: string;
  tool: string;
  transcriberProvider: TranscriberProvider;
  transcriberModel: string;
  modelProvider: ModelProvider;
  modelName: string;
  voiceId: string;
  language: LanguageCode;
  firstMessage: string;
}

export const DEFAULT_AGENT_VALUES: AgentFormValues = {
  name: '',
  description: '',
  agentGoal: '',
  websiteUrl: '',
  websiteSummary: '',
  tone: 'neutral',
  pacing: 'normal',
  tool: 'none',
  transcriberProvider: 'deepgram',
  transcriberModel: 'nova-2',
  modelProvider: 'openai',
  modelName: 'gpt-4o',
  voiceId: DEFAULT_VOICE_ID,
  language: 'en',
  firstMessage: '',
};

/** Form values for an existing agent (unknown voices/languages fall back to defaults). */
export function valuesFromAgent(agent: Agent): AgentFormValues {
  return {
    name: agent.name,
    description: agent.description || '',
    agentGoal: agent.agent_goal || '',
    websiteUrl: agent.website_url || '',
    websiteSummary: agent.website_summary || '',
    tone: agent.tone || 'neutral',
    pacing: agent.pacing || 'normal',
    tool: agent.tool || 'none',
    transcriberProvider: isTranscriberProvider(agent.transcriber_provider)
      ? agent.transcriber_provider
      : DEFAULT_AGENT_VALUES.transcriberProvider,
    transcriberModel: agent.transcriber_model,
    modelProvider: isModelProvider(agent.model_provider)
      ? agent.model_provider
      : DEFAULT_AGENT_VALUES.modelProvider,
    modelName: agent.model_name,
    voiceId: agent.voice_id in VOICES ? agent.voice_id : DEFAULT_VOICE_ID,
    language: isLanguageCode(agent.language) ? agent.language : 'en',
    firstMessage: agent.first_message || '',
  };
}

/** Request body for `POST/PATCH /api/agents`. */
export function toAgentInput(values: AgentFormValues): AgentInput {
  return {
    name: values.name,
    description: values.description,
    agent_goal: values.agentGoal,
    website_url: values.websiteUrl,
    website_summary: values.websiteSummary,
    tone: values.tone,
    pacing: values.pacing,
    tool: values.tool,
    transcriber_provider: values.transcriberProvider,
    transcriber_model: values.transcriberModel,
    model_provider: values.modelProvider,
    model_name: values.modelName,
    voice_provider: VOICE_PROVIDER,
    voice_id: values.voiceId,
    language: values.language,
    first_message: values.firstMessage,
  };
}

export type SetAgentField = <K extends keyof AgentFormValues>(
  key: K,
  value: AgentFormValues[K],
) => void;

/** State for the agent create/edit form. */
export function useAgentForm() {
  const [values, setValues] = useState<AgentFormValues>(DEFAULT_AGENT_VALUES);

  const setField: SetAgentField = useCallback((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  /** Switching provider also selects that provider's first model. */
  const setTranscriberProvider = useCallback((provider: TranscriberProvider) => {
    setValues((prev) => ({
      ...prev,
      transcriberProvider: provider,
      transcriberModel: TRANSCRIBERS[provider][0],
    }));
  }, []);

  const setModelProvider = useCallback((provider: ModelProvider) => {
    setValues((prev) => ({ ...prev, modelProvider: provider, modelName: MODELS[provider][0] }));
  }, []);

  const reset = useCallback((agent?: Agent | null) => {
    setValues(agent ? valuesFromAgent(agent) : DEFAULT_AGENT_VALUES);
  }, []);

  return { values, setField, setTranscriberProvider, setModelProvider, reset };
}
