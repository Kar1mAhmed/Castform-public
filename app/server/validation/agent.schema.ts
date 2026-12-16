import { z } from 'zod';

export const createAgentSchema = z.object({
  tool: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  agent_goal: z.string().min(1, 'Agent goal is required'),
  website_url: z.string().optional(),
  website_summary: z.string().optional(),
  tone: z.string(),
  pacing: z.string(),
  transcriber_provider: z.string(),
  transcriber_model: z.string(),
  model_provider: z.string(),
  model_name: z.string(),
  voice_provider: z.string(),
  voice_id: z.string(),
  language: z.string().optional(),
  first_message: z.string().optional(),
});

export const updateAgentSchema = createAgentSchema.partial().extend({
  id: z.string().min(1),
});

export const deleteAgentQuerySchema = z.object({
  id: z.string({ error: 'Agent ID is required' }).min(1, 'Agent ID is required'),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;
