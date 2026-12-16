import { z } from 'zod';

const MISSING = 'Missing required fields';

/** Contact as sent by the dashboard when placing a call. */
export const callContactSchema = z.object({
  id: z.string({ error: MISSING }).min(1, MISSING),
  name: z.string().nullish().transform((v) => v ?? ''),
  phone_number: z.string({ error: MISSING }).min(1, MISSING),
  email: z.string().nullish(),
  info: z.string().nullish(),
  list_id: z.union([z.number(), z.string()]).optional(),
});

export const createCallSchema = z.object({
  agentId: z.string({ error: MISSING }).min(1, MISSING),
  phoneNumberId: z.string({ error: MISSING }).min(1, MISSING),
  contact: callContactSchema,
});

export const MAX_BATCH_CONTACTS = 100;

export const batchCallSchema = z.object({
  agentId: z.string({ error: MISSING }).min(1, MISSING),
  phoneNumberId: z.string({ error: MISSING }).min(1, MISSING),
  contacts: z
    .array(callContactSchema, { error: 'Missing required fields or empty contact list' })
    .min(1, 'Missing required fields or empty contact list')
    .max(MAX_BATCH_CONTACTS, `Maximum ${MAX_BATCH_CONTACTS} contacts allowed per batch call`),
});

export const MAX_CALLS_PAGE_SIZE = 200;

export const listCallsQuerySchema = z.object({
  contactId: z.string().optional(),
  // Out-of-range or non-numeric values fall back to the defaults rather than failing.
  limit: z.coerce.number().int().min(1).max(MAX_CALLS_PAGE_SIZE).catch(50),
  offset: z.coerce.number().int().min(0).catch(0),
});

export type CallContactInput = z.infer<typeof callContactSchema>;
export type CreateCallInput = z.infer<typeof createCallSchema>;
export type BatchCallInput = z.infer<typeof batchCallSchema>;
export type ListCallsQuery = z.infer<typeof listCallsQuerySchema>;
