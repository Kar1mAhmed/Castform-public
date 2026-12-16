import 'server-only';
import type { VapiCallResponse } from '@/lib/types';
import { AppError, UnauthorizedError, UpstreamError } from '@/server/http';
import { getEnv } from '@/server/env';
import { logger } from '@/server/logger';

/**
 * Typed client for every Vapi REST call the app makes.
 *
 * Nothing outside this file should call `https://api.vapi.ai` directly.
 * Failures are thrown as `VapiError` (an `UpstreamError`, i.e. HTTP 502)
 * carrying Vapi's status and error body.
 */

const VAPI_BASE_URL = 'https://api.vapi.ai';

export class VapiError extends UpstreamError {
  constructor(
    message: string,
    /** HTTP status Vapi answered with. */
    public readonly vapiStatus: number,
    details?: unknown,
  ) {
    super(message, details);
  }
}

// ---- Payload types ---------------------------------------------------------

export interface VapiAssistantPayload {
  name?: string;
  firstMessage?: string;
  transcriber?: { provider: string; model: string };
  model?: {
    provider: string;
    model: string;
    messages: Array<{ role: 'system'; content: string }>;
    toolIds?: string[];
  };
  voice?: { provider: string; voiceId: string; language?: string };
}

interface JsonSchemaProperty {
  type: 'string';
  description: string;
}

export interface VapiApiRequestToolPayload {
  name: string;
  type: 'apiRequest';
  url: string;
  method: 'POST' | 'GET';
  /** Static headers, as a JSON schema whose properties carry a fixed `value`. */
  headers?: {
    type: 'object';
    properties: Record<string, { type: 'string'; value: string }>;
  };
  body: {
    type: 'object';
    properties: Record<string, JsonSchemaProperty>;
    required: string[];
  };
}

export interface VapiPhoneCallPayload {
  assistantId: string;
  phoneNumberId: string;
  customer: { number: string };
  assistantOverrides?: { variableValues?: Record<string, string> };
}

export interface VapiTwilioPhoneNumberPayload {
  provider: 'twilio';
  twilioAccountSid: string;
  twilioAuthToken: string;
  number: string;
}

export interface VapiPhoneNumberUpdatePayload {
  assistantId: string | null;
}

// ---- Response types --------------------------------------------------------

export interface VapiResource {
  id: string;
}

/** The call object Vapi returns when a call is created (passed through to the UI). */
export type VapiCreatedCall = VapiResource & Record<string, unknown>;

export interface VapiPhoneNumber extends VapiResource {
  number: string;
}

// ---- Transport -------------------------------------------------------------

function apiKey(): string {
  let key: string | undefined;
  try {
    key = getEnv().VAPI_PRIVATE_KEY;
  } catch {
    key = undefined;
  }
  key ||= process.env.VAPI_PRIVATE_KEY;
  if (!key) {
    throw new AppError('VAPI_PRIVATE_KEY is not configured', 500, 'config_error');
  }
  return key;
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  errorMessage: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey()}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${VAPI_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await readBody(res);
  if (!res.ok) {
    logger.error(`Vapi ${method} ${path} failed with ${res.status}`, data);
    throw new VapiError(errorMessage, res.status, data);
  }
  return data as T;
}

// ---- Endpoints -------------------------------------------------------------

export const vapi = {
  assistants: {
    create: (payload: VapiAssistantPayload) =>
      request<VapiResource>('POST', '/assistant', 'Failed to create assistant with Vapi', payload),
    update: (id: string, payload: VapiAssistantPayload) =>
      request<VapiResource>(
        'PATCH',
        `/assistant/${encodeURIComponent(id)}`,
        'Failed to update assistant with Vapi',
        payload,
      ),
    delete: (id: string) =>
      request<unknown>('DELETE', `/assistant/${encodeURIComponent(id)}`, 'Failed to delete assistant from Vapi'),
  },

  tools: {
    create: (payload: VapiApiRequestToolPayload) =>
      request<VapiResource>('POST', '/tool', 'Failed to create Vapi tool', payload),
    delete: (id: string) => request<unknown>('DELETE', `/tool/${encodeURIComponent(id)}`, 'Failed to delete Vapi tool'),
  },

  calls: {
    createPhoneCall: (payload: VapiPhoneCallPayload) =>
      request<VapiCreatedCall>('POST', '/call/phone', 'Failed to create call', payload),
    get: (id: string) =>
      request<VapiCallResponse>('GET', `/call/${encodeURIComponent(id)}`, 'Failed to fetch call details'),
  },

  phoneNumbers: {
    create: (payload: VapiTwilioPhoneNumberPayload) =>
      request<VapiPhoneNumber>('POST', '/phone-number', 'Failed to create phone number with Vapi', payload),
    update: (id: string, payload: VapiPhoneNumberUpdatePayload) =>
      request<VapiPhoneNumber>(
        'PATCH',
        `/phone-number/${encodeURIComponent(id)}`,
        'Failed to update phone number with Vapi',
        payload,
      ),
    delete: (id: string) =>
      request<unknown>(
        'DELETE',
        `/phone-number/${encodeURIComponent(id)}`,
        'Failed to disconnect phone number via Vapi',
      ),
  },
};

// ---- Webhook authentication --------------------------------------------------

let warnedMissingSecret = false;

/** The shared secret Vapi sends (and our tools send) in `x-vapi-secret`, if configured. */
export function vapiSecret(): string | undefined {
  let secret: string | undefined;
  try {
    secret = getEnv().VAPI_SECRET;
  } catch {
    secret = undefined;
  }
  return secret || process.env.VAPI_SECRET || undefined;
}

/** Compares two strings in time independent of where they differ. */
function timingSafeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

/**
 * Verifies that a webhook request really comes from Vapi.
 *
 * Vapi sends the server secret configured on the assistant / org in the
 * `x-vapi-secret` header (a `Bearer` Authorization header is accepted too).
 * When `VAPI_SECRET` is not configured the request is let through with a
 * warning so that existing deployments keep working; set it to enforce.
 */
export function verifyWebhookRequest(headers: Headers): void {
  const expected = vapiSecret();
  if (!expected) {
    if (!warnedMissingSecret) {
      logger.warn('VAPI_SECRET is not set: Vapi webhook requests are NOT authenticated');
      warnedMissingSecret = true;
    }
    return;
  }

  const bearer = headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  const provided = headers.get('x-vapi-secret') ?? bearer;
  if (!provided || !timingSafeEqual(provided, expected)) {
    logger.warn('Rejected Vapi webhook with missing or invalid secret');
    throw new UnauthorizedError('Invalid webhook secret');
  }
}
