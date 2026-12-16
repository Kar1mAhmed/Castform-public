import 'server-only';
import { NotFoundError } from '@/server/http';
import { logger } from '@/server/logger';
import { vapi, type VapiPhoneCallPayload } from '@/server/integrations/vapi';
import * as agentRepo from '@/server/db/repositories/agent.repository';
import type { AgentRow } from '@/server/db/repositories/agent.repository';
import * as callRepo from '@/server/db/repositories/call.repository';
import type { CallContactInput, CreateCallInput, ListCallsQuery } from '@/server/validation/call.schema';
import { assertCanMakeCalls } from './call-eligibility';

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
  contact: CallContactInput,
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

/** Places one outbound call and records it. Returns Vapi's call object plus local metadata. */
export async function placeCall(accountId: string, input: CreateCallInput) {
  await assertCanMakeCalls(accountId);
  const agent = await findAgentForCalls(accountId, input.agentId);

  const callData = await vapi.calls.createPhoneCall(
    buildPhoneCallPayload(agent.id, input.phoneNumberId, input.contact),
  );

  const callName = buildCallName(input.contact.phone_number, agent.name);
  try {
    await callRepo.insert({
      id: callData.id,
      accountId,
      contactId: input.contact.id,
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
