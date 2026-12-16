import { apiRequest } from '@/lib/api-client';
import type { Call, Contact } from '@/lib/types';

/** A call row as returned by `GET /api/calls` (joined with contact and agent). */
export interface CallWithDetails extends Call {
  contact_name: string;
  contact_phone: string;
  agent_name: string;
}

export interface StartCallInput {
  agentId: string;
  phoneNumberId: string;
  contact: Pick<Contact, 'id' | 'name' | 'email' | 'phone_number' | 'info' | 'list_id'>;
}

export interface StartBatchCallInput {
  agentId: string;
  phoneNumberId: string;
  contacts: Contact[];
}

export interface ContactCallResult {
  contactId: string;
  contactName: string;
  contactPhone: string;
  success: boolean;
  callId?: string;
  error?: string;
}

export interface BatchCallResult {
  success: boolean;
  totalContacts: number;
  successfulCalls: number;
  failedCalls: number;
  errors: string[];
  callIds: string[];
  contactResults: ContactCallResult[];
}

export const callsApi = {
  /** `GET /api/calls` */
  list: () =>
    apiRequest<CallWithDetails[]>('/api/calls', { errorMessage: 'Failed to fetch calls' }),

  /** `GET /api/calls?contactId=` */
  listForContact: (contactId: string) =>
    apiRequest<CallWithDetails[]>(`/api/calls?contactId=${contactId}`, {
      errorMessage: 'Failed to fetch call history',
    }),

  /** `POST /api/calls` — start a single outbound call. */
  start: (input: StartCallInput) =>
    apiRequest<unknown>('/api/calls', {
      method: 'POST',
      json: input,
      errorMessage: 'Failed to initiate call',
    }),

  /** `POST /api/calls/batch` — start an outbound campaign for several contacts. */
  startBatch: (input: StartBatchCallInput) =>
    apiRequest<BatchCallResult>('/api/calls/batch', {
      method: 'POST',
      json: input,
      errorMessage: 'Failed to initiate batch calls',
    }),
};
