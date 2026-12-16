import { z } from 'zod';

const required = z.string({ error: 'Missing required fields' }).trim().min(1, 'Missing required fields');

export const connectPhoneNumberSchema = z.object({
  name: required,
  twilioAccountSid: required,
  twilioAuthToken: required,
  /** E.164 format. */
  number: required,
});

export const updatePhoneNumberSchema = z.object({
  /** Agent that answers inbound calls; null/empty removes the assignment. */
  inbound_agent_id: z.string().nullish(),
});

export type ConnectPhoneNumberInput = z.infer<typeof connectPhoneNumberSchema>;
export type UpdatePhoneNumberInput = z.infer<typeof updatePhoneNumberSchema>;
