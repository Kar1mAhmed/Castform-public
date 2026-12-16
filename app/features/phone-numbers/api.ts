import { apiRequest, isApiError } from '@/lib/api-client';

/** The connected number as returned by `GET /api/phone-numbers`. */
export interface ConnectedPhoneNumber {
  /** Vapi phone number id (used as `phoneNumberId` when starting calls). */
  id: string;
  name: string;
  number: string;
  inbound_agent_id?: string;
}

export interface ConnectPhoneNumberInput {
  name: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  number: string;
}

export const phoneNumbersApi = {
  /** `GET /api/phone-numbers` — throws `ApiError` (404 when none is connected). */
  get: () =>
    apiRequest<ConnectedPhoneNumber>('/api/phone-numbers', {
      errorMessage: 'Failed to fetch your connected phone number.',
    }),

  /** Like `get`, but resolves `null` when no number is connected (404). */
  getOrNull: async (): Promise<ConnectedPhoneNumber | null> => {
    try {
      return await phoneNumbersApi.get();
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },

  /** `POST /api/phone-numbers` */
  connect: (input: ConnectPhoneNumberInput) =>
    apiRequest<ConnectedPhoneNumber>('/api/phone-numbers', {
      method: 'POST',
      json: input,
      errorMessage: 'Failed to connect phone number. Please check the details and try again.',
    }),

  /** `PATCH /api/phone-numbers` — `null` removes the inbound agent. */
  setInboundAgent: (agentId: string | null) =>
    apiRequest<unknown>('/api/phone-numbers', {
      method: 'PATCH',
      json: { inbound_agent_id: agentId },
      errorMessage: 'Failed to update inbound agent',
    }),

  /** `DELETE /api/phone-numbers` */
  disconnect: () =>
    apiRequest<unknown>('/api/phone-numbers', {
      method: 'DELETE',
      errorMessage: 'Failed to disconnect phone number',
    }),
};
