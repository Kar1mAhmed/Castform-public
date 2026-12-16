import 'server-only';
import { ConflictError, NotFoundError } from '@/server/http';
import { logger } from '@/server/logger';
import { vapi, VapiError } from '@/server/integrations/vapi';
import * as phoneRepo from '@/server/db/repositories/phone-number.repository';
import * as agentRepo from '@/server/db/repositories/agent.repository';
import type { ConnectPhoneNumberInput } from '@/server/validation/phone-number.schema';
import { assertCanMakeCalls } from './call-eligibility';

/** The account's connected number, in the shape the UI reads (`id` is the Vapi id). */
export async function getPhoneNumber(accountId: string) {
  const phone = await phoneRepo.findByAccount(accountId);
  if (!phone) throw new NotFoundError('No phone number connected');
  return {
    id: phone.vapi_phone_number_id,
    name: phone.name,
    number: phone.number,
    inbound_agent_id: phone.inbound_agent_id,
  };
}

/** Imports a Twilio number into Vapi and links it to the account. */
export async function connectPhoneNumber(accountId: string, input: ConnectPhoneNumberInput) {
  await assertCanMakeCalls(accountId, 'Phone number connection failed, make sure you have a valid subscription');

  if (await phoneRepo.findByAccount(accountId)) {
    throw new ConflictError('A phone number is already connected.');
  }

  const created = await vapi.phoneNumbers.create({
    provider: 'twilio',
    twilioAccountSid: input.twilioAccountSid,
    twilioAuthToken: input.twilioAuthToken,
    number: input.number,
  });

  await phoneRepo.insert(accountId, { vapiPhoneNumberId: created.id, name: input.name, number: created.number });
  logger.info('Phone number connected', { accountId, vapiPhoneNumberId: created.id });

  return { success: true, id: created.id, name: input.name, number: created.number };
}

/** Assigns (or, with a falsy id, removes) the agent that answers inbound calls. */
export async function setInboundAgent(accountId: string, agentId: string | null | undefined) {
  const phone = await phoneRepo.findByAccount(accountId);
  if (!phone) throw new NotFoundError('No phone number connected');

  const inboundAgentId = agentId || null;
  if (inboundAgentId && !(await agentRepo.findForAccount(inboundAgentId, accountId))) {
    throw new NotFoundError('Agent not found or does not belong to user');
  }

  await vapi.phoneNumbers.update(phone.vapi_phone_number_id, { assistantId: inboundAgentId });
  await phoneRepo.setInboundAgent(accountId, inboundAgentId);

  return {
    success: true,
    message: inboundAgentId ? 'Inbound agent assigned successfully' : 'Inbound agent removed successfully',
    inbound_agent_id: inboundAgentId,
  };
}

/**
 * Removes the number from Vapi and unlinks it. If Vapi no longer knows the
 * number, the stale row is removed and a 404 is reported.
 */
export async function disconnectPhoneNumber(accountId: string) {
  const phone = await phoneRepo.findByAccount(accountId);
  if (!phone) throw new NotFoundError('No phone number to disconnect');

  try {
    await vapi.phoneNumbers.delete(phone.vapi_phone_number_id);
  } catch (error) {
    if (error instanceof VapiError && error.vapiStatus === 404) {
      await phoneRepo.deleteByAccount(accountId);
      throw new NotFoundError('Phone number connection lost from vapi');
    }
    throw error;
  }

  await phoneRepo.deleteByAccount(accountId);
  logger.info('Phone number disconnected', { accountId });
  return { message: 'Phone number disconnected successfully' };
}
