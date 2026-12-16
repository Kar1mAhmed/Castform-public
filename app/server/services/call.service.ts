import 'server-only';
import { checkAndChargeUsage } from '@/server/services/billing.service';
import { BadRequestError, NotFoundError } from '@/server/http';
import { logger } from '@/server/logger';
import { vapi, type VapiPhoneCallPayload } from '@/server/integrations/vapi';
import * as agentRepo from '@/server/db/repositories/agent.repository';
import type { AgentRow } from '@/server/db/repositories/agent.repository';
import * as callRepo from '@/server/db/repositories/call.repository';
import type { CallableContact, CallOutcome } from '@/server/db/repositories/call.repository';
import * as phoneRepo from '@/server/db/repositories/phone-number.repository';
import type {
  BatchCallInput,
  CreateCallInput,
  ListCallsQuery,
  VapiWebhookMessage,
} from '@/server/validation/call.schema';
import { assertCanMakeCalls } from './call-eligibility';

const CONTACT_NOT_FOUND = 'Contact not found or access denied';

/** Normalises a phone number to E.164, assuming North America for bare 10/11-digit numbers. */
export function formatToE164(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  if (phoneNumber.trim().startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  return `+${digits}`;
}

/** Display name stored with each call: "<contact number> - <agent name> - YYYY-MM-DD". */
export function buildCallName(contactPhone: string, agentName: string, date = new Date()): string {
  return `${contactPhone} - ${agentName} - ${date.toISOString().split('T')[0]}`;
}

export function buildPhoneCallPayload(
  agentId: string,
  phoneNumberId: string,
  contact: CallableContact,
): VapiPhoneCallPayload {
  return {
    assistantId: agentId,
    phoneNumberId,
    customer: { number: formatToE164(contact.phone_number) },
    assistantOverrides: {
      variableValues: {
        name: contact.name || '',
        phone_number: contact.phone_number || '',
        email: contact.email || '',
        info: contact.info || '',
      },
    },
  };
}

export async function findAgentForCalls(accountId: string, agentId: string): Promise<AgentRow> {
  const agent = await agentRepo.findForAccount(agentId, accountId);
  if (!agent) throw new NotFoundError('Agent not found or access denied');
  return agent;
}

/** Only the account's own connected number may be used as caller id. */
async function assertPhoneNumberForAccount(accountId: string, phoneNumberId: string): Promise<void> {
  const phone = await phoneRepo.findByAccount(accountId);
  if (!phone || phone.vapi_phone_number_id !== phoneNumberId) {
    throw new NotFoundError('Phone number not found or access denied');
  }
}

/** Places one outbound call and records it. Returns Vapi's call object plus local metadata. */
export async function placeCall(accountId: string, input: CreateCallInput) {
  await assertCanMakeCalls(accountId);
  const agent = await findAgentForCalls(accountId, input.agentId);
  await assertPhoneNumberForAccount(accountId, input.phoneNumberId);

  // Call details come from the stored contact, never from the request body.
  const contact = (await callRepo.findContactsForAccount(accountId, [input.contact.id])).get(input.contact.id);
  if (!contact) throw new NotFoundError(CONTACT_NOT_FOUND);

  const callData = await vapi.calls.createPhoneCall(buildPhoneCallPayload(agent.id, input.phoneNumberId, contact));

  const callName = buildCallName(contact.phone_number, agent.name);
  try {
    await callRepo.insert({
      id: callData.id,
      accountId,
      contactId: contact.id,
      agentId: agent.id,
      callName,
      status: 'in-progress',
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    // The call is already ringing; don't fail the request because bookkeeping failed.
    logger.error('Failed to save call record', { callId: callData.id, error });
  }

  return { ...callData, localCallId: crypto.randomUUID(), callName };
}

export function listCalls(accountId: string, query: ListCallsQuery) {
  return callRepo.listForAccount(accountId, query);
}

/** A stored call merged with the live details (transcript, recording, analysis, ...) from Vapi. */
export async function getCallDetails(accountId: string, callId: string) {
  const call = await callRepo.findWithNamesForAccount(callId, accountId);
  if (!call) throw new NotFoundError('Call not found or access denied');

  const vapiCall = await vapi.calls.get(call.id);

  const duration =
    vapiCall.startedAt && vapiCall.endedAt
      ? Math.round((new Date(vapiCall.endedAt).getTime() - new Date(vapiCall.startedAt).getTime()) / 1000)
      : null;

  if (duration !== call.duration || (vapiCall.cost && vapiCall.cost !== call.cost)) {
    await callRepo.updateMetrics(call.id, accountId, { duration, cost: vapiCall.cost || null });
  }

  return {
    ...call,
    vapiData: vapiCall,
    transcript: vapiCall.transcript,
    recordingUrl: vapiCall.recordingUrl,
    stereoRecordingUrl: vapiCall.stereoRecordingUrl,
    summary: vapiCall.summary,
    analysis: vapiCall.analysis,
    artifacts: vapiCall.artifacts,
    messages: vapiCall.messages,
    endedReason: vapiCall.endedReason,
    startedAt: vapiCall.startedAt,
    endedAt: vapiCall.endedAt,
  };
}

// ---- Batch calls ------------------------------------------------------------

/** How many Vapi calls are started concurrently. */
const CONCURRENCY = 10;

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

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'details' in error) {
    const details = (error as { details?: unknown }).details;
    if (details && typeof details === 'object' && 'message' in details) {
      const message = (details as { message?: unknown }).message;
      if (typeof message === 'string') return message;
    }
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

/**
 * Calls every contact with the given agent, CONCURRENCY at a time. Individual
 * failures are reported per contact instead of failing the whole batch.
 */
export async function placeBatchCalls(accountId: string, input: BatchCallInput): Promise<BatchCallResult> {
  await assertCanMakeCalls(accountId, 'Batch calls not allowed');
  const agent = await findAgentForCalls(accountId, input.agentId);
  await assertPhoneNumberForAccount(accountId, input.phoneNumberId);
  const ownedContacts = await callRepo.findContactsForAccount(
    accountId,
    input.contacts.map((c) => c.id),
  );

  const result: BatchCallResult = {
    success: true,
    totalContacts: input.contacts.length,
    successfulCalls: 0,
    failedCalls: 0,
    errors: [],
    callIds: [],
    contactResults: [],
  };

  const createdAt = new Date().toISOString();

  const callContact = async (requested: BatchCallInput['contacts'][number]): Promise<void> => {
    // Call details come from the stored contact, never from the request body.
    const contact = ownedContacts.get(requested.id);
    const contactResult: ContactCallResult = {
      contactId: requested.id,
      contactName: contact?.name ?? requested.name,
      contactPhone: contact?.phone_number ?? requested.phone_number,
      success: false,
    };
    result.contactResults.push(contactResult);

    if (!contact) {
      contactResult.error = CONTACT_NOT_FOUND;
      result.errors.push(`${CONTACT_NOT_FOUND}: ${requested.id}`);
      result.failedCalls++;
      return;
    }

    let callId: string;
    try {
      const call = await vapi.calls.createPhoneCall(buildPhoneCallPayload(agent.id, input.phoneNumberId, contact));
      callId = call.id;
    } catch (error) {
      const message = errorMessage(error);
      contactResult.error = message;
      result.errors.push(`Call failed for ${contact.name}: ${message}`);
      result.failedCalls++;
      return;
    }

    try {
      await callRepo.insert({
        id: callId,
        accountId,
        contactId: contact.id,
        agentId: agent.id,
        callName: buildCallName(contact.phone_number, agent.name),
        status: 'in-progress',
        createdAt,
      });
    } catch (error) {
      logger.error('Failed to save batch call record', { callId, error });
      contactResult.error = 'Failed to save call record';
      result.errors.push(`Failed to save call record for ${contact.name}`);
      result.failedCalls++;
      return;
    }

    contactResult.success = true;
    contactResult.callId = callId;
    result.successfulCalls++;
    result.callIds.push(callId);
  };

  for (let i = 0; i < input.contacts.length; i += CONCURRENCY) {
    await Promise.all(input.contacts.slice(i, i + CONCURRENCY).map(callContact));
  }

  result.success = result.successfulCalls > 0;
  logger.info('Batch call finished', {
    accountId,
    total: result.totalContacts,
    successful: result.successfulCalls,
    failed: result.failedCalls,
  });
  return result;
}

// ---- Vapi webhook ------------------------------------------------------------

export type WebhookResult = { success: true; message: 'Event ignored' | 'Call updated successfully' };

/**
 * Records the outcome of a finished call reported by Vapi and, once the
 * final report with a cost arrives, triggers usage billing for the owner.
 * Events other than "call ended" are acknowledged and ignored.
 */
export async function handleVapiWebhook(message: VapiWebhookMessage): Promise<WebhookResult> {
  const isEndOfCallReport = message.type === 'end-of-call-report';
  const isStatusUpdateEnded = message.type === 'status-update' && message.status === 'ended';
  if (!isEndOfCallReport && !isStatusUpdateEnded) {
    return { success: true, message: 'Event ignored' };
  }

  const callId = message.call?.id;
  if (!callId) throw new BadRequestError('Webhook message has no call id');

  const call = await callRepo.findOwnerById(callId);
  if (!call) {
    logger.warn('Vapi webhook for unknown call', { callId, type: message.type });
    throw new NotFoundError('Call record not found');
  }

  const outcome: CallOutcome = {
    status: message.endedReason === 'customer-busy' ? 'customer-busy' : 'completed',
    end_reason: message.endedReason || 'Unknown',
    updated_at: new Date().toISOString(),
  };
  if (isEndOfCallReport) {
    outcome.cost = message.cost || null;
    outcome.transcript = message.transcript || null;
    outcome.recording_url = message.recordingUrl || message.stereoRecordingUrl || null;
    if (message.durationSeconds) outcome.duration = Math.round(message.durationSeconds);
  }
  await callRepo.recordOutcome(callId, outcome);
  logger.info('Call outcome recorded', { callId, type: message.type, status: outcome.status });

  if (isEndOfCallReport && message.cost) {
    try {
      await checkAndChargeUsage(call.user_id);
    } catch (error) {
      // Billing problems must not make Vapi retry the webhook.
      logger.error('Usage billing check failed after call', { callId, error });
    }
  }

  return { success: true, message: 'Call updated successfully' };
}
