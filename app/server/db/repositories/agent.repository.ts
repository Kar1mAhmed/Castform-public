import 'server-only';
import type { Agent } from '@/lib/types';
import { execute, queryAll, queryFirst } from '@/server/db/query';

/** A row of the `Agents` table. The Vapi assistant id doubles as the primary key. */
export type AgentRow = Agent & { vapi_tool_id: string | null };

/** Columns a caller may write. Anything else is ignored by `update`. */
export const AGENT_WRITABLE_COLUMNS = [
  'name',
  'description',
  'prompt',
  'agent_goal',
  'website_url',
  'website_summary',
  'tone',
  'pacing',
  'transcriber_provider',
  'transcriber_model',
  'model_provider',
  'model_name',
  'voice_provider',
  'voice_id',
  'language',
  'first_message',
  'tool',
  'vapi_tool_id',
] as const;

export type AgentWritableColumn = (typeof AGENT_WRITABLE_COLUMNS)[number];
export type AgentUpdate = Partial<Record<AgentWritableColumn, string | null>>;

export interface NewAgent {
  id: string;
  accountId: string;
  name: string;
  description: string | null;
  prompt: string;
  agent_goal: string;
  website_url: string | null;
  website_summary: string | null;
  tone: string;
  pacing: string;
  transcriber_provider: string;
  transcriber_model: string;
  model_provider: string;
  model_name: string;
  voice_provider: string;
  voice_id: string;
  language: string;
  first_message: string | null;
  tool: string | null;
  vapi_tool_id: string | null;
}

export function listByAccount(accountId: string): Promise<AgentRow[]> {
  return queryAll<AgentRow>('SELECT * FROM Agents WHERE user_id = ? ORDER BY created_at DESC', accountId);
}

export function findForAccount(id: string, accountId: string): Promise<AgentRow | null> {
  return queryFirst<AgentRow>('SELECT * FROM Agents WHERE id = ? AND user_id = ?', id, accountId);
}

export async function insert(agent: NewAgent): Promise<void> {
  await execute(
    `INSERT INTO Agents (user_id, id, name, description, prompt, agent_goal, website_url, website_summary, tone, pacing,
       transcriber_provider, transcriber_model, model_provider, model_name, voice_provider, voice_id, language,
       first_message, tool, vapi_tool_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    agent.accountId,
    agent.id,
    agent.name,
    agent.description,
    agent.prompt,
    agent.agent_goal,
    agent.website_url,
    agent.website_summary,
    agent.tone,
    agent.pacing,
    agent.transcriber_provider,
    agent.transcriber_model,
    agent.model_provider,
    agent.model_name,
    agent.voice_provider,
    agent.voice_id,
    agent.language,
    agent.first_message,
    agent.tool,
    agent.vapi_tool_id,
  );
}

/** Updates the given columns of an agent owned by `accountId`. Unknown keys are dropped. */
export async function update(id: string, accountId: string, changes: AgentUpdate): Promise<void> {
  const entries = Object.entries(changes).filter(
    ([key, value]) => (AGENT_WRITABLE_COLUMNS as readonly string[]).includes(key) && value !== undefined,
  );
  if (entries.length === 0) return;

  const setClause = entries.map(([key]) => `${key} = ?`).join(', ');
  await execute(
    `UPDATE Agents SET ${setClause} WHERE id = ? AND user_id = ?`,
    ...entries.map(([, value]) => value),
    id,
    accountId,
  );
}

export async function deleteForAccount(id: string, accountId: string): Promise<void> {
  await execute('DELETE FROM Agents WHERE id = ? AND user_id = ?', id, accountId);
}
