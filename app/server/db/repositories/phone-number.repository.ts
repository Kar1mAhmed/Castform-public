import 'server-only';
import type { PhoneNumber } from '@/lib/types';
import { execute, queryFirst } from '@/server/db/query';

/** Each account has at most one connected phone number. */
export function findByAccount(accountId: string): Promise<PhoneNumber | null> {
  return queryFirst<PhoneNumber>('SELECT * FROM phone_numbers WHERE user_id = ?', accountId);
}

export async function insert(
  accountId: string,
  phone: { vapiPhoneNumberId: string; name: string; number: string },
): Promise<void> {
  await execute(
    'INSERT INTO phone_numbers (user_id, vapi_phone_number_id, name, number) VALUES (?, ?, ?, ?)',
    accountId,
    phone.vapiPhoneNumberId,
    phone.name,
    phone.number,
  );
}

export async function setInboundAgent(accountId: string, agentId: string | null): Promise<void> {
  await execute(
    'UPDATE phone_numbers SET inbound_agent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
    agentId,
    accountId,
  );
}

export async function deleteByAccount(accountId: string): Promise<void> {
  await execute('DELETE FROM phone_numbers WHERE user_id = ?', accountId);
}
