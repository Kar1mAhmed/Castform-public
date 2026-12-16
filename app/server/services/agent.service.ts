import 'server-only';
import { getCalendarConnection } from '@/server/services/calendar.service';
import { BadRequestError, NotFoundError } from '@/server/http';
import { getEnv } from '@/server/env';
import { logger } from '@/server/logger';
import { vapi, vapiSecret, VapiError, type VapiAssistantPayload } from '@/server/integrations/vapi';
import * as agentRepo from '@/server/db/repositories/agent.repository';
import type { AgentRow, AgentUpdate } from '@/server/db/repositories/agent.repository';
import type { CreateAgentInput, UpdateAgentInput } from '@/server/validation/agent.schema';
import { assertCanMakeCalls } from './call-eligibility';
import { BOOK_MEETING_TOOL, buildBookMeetingTool, buildSystemPrompt } from './agent-prompt';

function apiBaseUrl(): string {
  let url: string | undefined;
  try {
    url = getEnv().API_BASE_URL;
  } catch {
    url = undefined;
  }
  return url || process.env.API_BASE_URL || '';
}

async function assertCalendarConnected(accountId: string, message: string): Promise<void> {
  const connection = await getCalendarConnection(accountId);
  if (!connection) throw new BadRequestError(message);
}

interface AssistantFields {
  name: string;
  first_message?: string | null;
  transcriber_provider: string;
  transcriber_model: string;
  model_provider: string;
  model_name: string;
  voice_provider: string;
  voice_id: string;
  language?: string | null;
}

function buildAssistantPayload(fields: AssistantFields, prompt: string, toolIds: string[] | undefined): VapiAssistantPayload {
  return {
    transcriber: { provider: fields.transcriber_provider, model: fields.transcriber_model },
    model: {
      provider: fields.model_provider,
      model: fields.model_name,
      messages: [{ role: 'system', content: prompt }],
      ...(toolIds && { toolIds }),
    },
    voice: {
      provider: fields.voice_provider,
      voiceId: fields.voice_id,
      ...(fields.language && fields.voice_provider === '11labs' && { language: fields.language }),
    },
    name: fields.name,
    firstMessage: fields.first_message ?? undefined,
  };
}

export function listAgents(accountId: string): Promise<AgentRow[]> {
  return agentRepo.listByAccount(accountId);
}

/** Creates the Vapi assistant (and booking tool, if requested) and stores the agent. */
export async function createAgent(accountId: string, input: CreateAgentInput) {
  await assertCanMakeCalls(accountId, 'Agent creation failed, make sure you have a valid subscription');

  let vapiToolId: string | null = null;
  if (input.tool === BOOK_MEETING_TOOL) {
    await assertCalendarConnected(
      accountId,
      'You must connect a calendar before creating an agent with the booking tool.',
    );
    const tool = await vapi.tools.create(buildBookMeetingTool(accountId, apiBaseUrl(), vapiSecret()));
    vapiToolId = tool.id;
  }

  const prompt = buildSystemPrompt(input);
  const assistant = await vapi.assistants.create(
    buildAssistantPayload(input, prompt, vapiToolId ? [vapiToolId] : undefined),
  );

  await agentRepo.insert({
    id: assistant.id,
    accountId,
    name: input.name,
    description: input.description || null,
    prompt,
    agent_goal: input.agent_goal,
    website_url: input.website_url || null,
    website_summary: input.website_summary || null,
    tone: input.tone,
    pacing: input.pacing,
    transcriber_provider: input.transcriber_provider,
    transcriber_model: input.transcriber_model,
    model_provider: input.model_provider,
    model_name: input.model_name,
    voice_provider: input.voice_provider,
    voice_id: input.voice_id,
    language: input.language || 'en',
    first_message: input.first_message || null,
    tool: input.tool || null,
    vapi_tool_id: vapiToolId,
  });

  logger.info('Agent created', { agentId: assistant.id, accountId });
  return agentRepo.findForAccount(assistant.id, accountId);
}

/** Applies a partial update to the agent, keeping Vapi (assistant + booking tool) in sync. */
export async function updateAgent(accountId: string, input: UpdateAgentInput): Promise<void> {
  const { id: agentId, ...changes } = input;

  const current = await agentRepo.findForAccount(agentId, accountId);
  if (!current) throw new NotFoundError('Agent not found');

  const merged = { ...current, ...changes };

  if (merged.tool === BOOK_MEETING_TOOL) {
    await assertCalendarConnected(
      accountId,
      'You must connect a calendar before enabling the booking tool for an agent.',
    );
  }

  // Reconcile the Vapi booking tool with the desired state. Comparing against
  // the merged agent (not the raw patch) means a partial update that omits
  // `tool` leaves an existing booking tool alone.
  const wantsBookingTool = merged.tool === BOOK_MEETING_TOOL;
  let vapiToolId = current.vapi_tool_id;

  if (!wantsBookingTool && vapiToolId) {
    const staleToolId = vapiToolId;
    await vapi.tools.delete(staleToolId).catch((error) => {
      logger.warn('Failed to delete Vapi booking tool', { toolId: staleToolId, error });
    });
    vapiToolId = null;
  } else if (wantsBookingTool && !vapiToolId) {
    const tool = await vapi.tools.create(buildBookMeetingTool(accountId, apiBaseUrl(), vapiSecret()));
    vapiToolId = tool.id;
  }
  const toolIds = vapiToolId ? [vapiToolId] : [];

  const prompt = buildSystemPrompt(merged);
  await vapi.assistants.update(current.id, buildAssistantPayload(merged, prompt, toolIds));

  const update: AgentUpdate = { ...changes, prompt, vapi_tool_id: vapiToolId };
  await agentRepo.update(agentId, accountId, update);
}

/**
 * Deletes the Vapi assistant and its booking tool, then the agent row. An
 * assistant that no longer exists in Vapi does not block the deletion.
 */
export async function deleteAgent(accountId: string, agentId: string): Promise<void> {
  const agent = await agentRepo.findForAccount(agentId, accountId);
  if (!agent) throw new NotFoundError('Agent not found');

  try {
    await vapi.assistants.delete(agent.id);
  } catch (error) {
    if (!(error instanceof VapiError && error.vapiStatus === 404)) throw error;
    logger.warn('Vapi assistant already gone; deleting local agent', { agentId });
  }

  if (agent.vapi_tool_id) {
    const toolId = agent.vapi_tool_id;
    await vapi.tools.delete(toolId).catch((error) => {
      logger.warn('Failed to delete Vapi booking tool', { toolId, error });
    });
  }

  await agentRepo.deleteForAccount(agentId, accountId);
  logger.info('Agent deleted', { agentId, accountId });
}
