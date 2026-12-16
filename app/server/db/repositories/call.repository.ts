import 'server-only';
import type { Call } from '@/lib/types';
import { execute, queryAll, queryFirst } from '@/server/db/query';

/** A call joined with the contact and agent names shown in the UI. */
export type CallWithNames = Call & {
  contact_name: string;
  contact_phone: string;
  agent_name: string;
};

export interface NewCall {
  /** The Vapi call id doubles as the primary key. */
  id: string;
  accountId: string;
  contactId: string;
  agentId: string;
  callName: string;
  status: string;
  createdAt: string;
}

/** Columns the Vapi webhook may update. */
export interface CallOutcome {
  status: string;
  end_reason: string;
  updated_at: string;
  cost?: number | null;
  transcript?: string | null;
  recording_url?: string | null;
  duration?: number;
}

const SELECT_WITH_NAMES = `
  SELECT c.*,
         Contacts.name AS contact_name,
         Contacts.phone_number AS contact_phone,
         Agents.name AS agent_name
  FROM Calls c
  JOIN Contacts ON c.contact_id = Contacts.id
  JOIN Agents ON c.agent_id = Agents.id`;

export async function insert(call: NewCall): Promise<void> {
  await execute(
    `INSERT INTO Calls (id, user_id, contact_id, agent_id, call_name, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    call.id,
    call.accountId,
    call.contactId,
    call.agentId,
    call.callName,
    call.status,
    call.createdAt,
    call.createdAt,
  );
}

export function listForAccount(
  accountId: string,
  options: { contactId?: string; limit: number; offset: number },
): Promise<CallWithNames[]> {
  const params: unknown[] = [accountId];
  let sql = `${SELECT_WITH_NAMES} WHERE c.user_id = ?`;
  if (options.contactId) {
    sql += ' AND c.contact_id = ?';
    params.push(options.contactId);
  }
  sql += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
  params.push(options.limit, options.offset);
  return queryAll<CallWithNames>(sql, ...params);
}

export function findWithNamesForAccount(id: string, accountId: string): Promise<CallWithNames | null> {
  return queryFirst<CallWithNames>(`${SELECT_WITH_NAMES} WHERE c.id = ? AND c.user_id = ?`, id, accountId);
}

export async function updateMetrics(
  id: string,
  accountId: string,
  metrics: { duration: number | null; cost: number | null },
): Promise<void> {
  await execute(
    'UPDATE Calls SET duration = ?, cost = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
    metrics.duration,
    metrics.cost,
    id,
    accountId,
  );
}

/** Looks a call up by its Vapi id regardless of owner. Only for trusted server-to-server flows (webhooks). */
export function findOwnerById(id: string): Promise<{ id: string; user_id: string } | null> {
  return queryFirst<{ id: string; user_id: string }>('SELECT id, user_id FROM Calls WHERE id = ?', id);
}

export async function recordOutcome(id: string, outcome: CallOutcome): Promise<void> {
  const columns: Array<keyof CallOutcome> = [
    'status',
    'end_reason',
    'updated_at',
    'cost',
    'transcript',
    'recording_url',
    'duration',
  ];
  const entries = columns.filter((key) => outcome[key] !== undefined).map((key) => [key, outcome[key]] as const);
  const setClause = entries.map(([key]) => `${key} = ?`).join(', ');
  await execute(`UPDATE Calls SET ${setClause} WHERE id = ?`, ...entries.map(([, value]) => value), id);
}

/** The contact fields a call needs. */
export interface CallableContact {
  id: string;
  name: string;
  phone_number: string;
  email: string | null;
  info: string | null;
}

/** D1 allows at most 100 bound parameters per statement. */
const CONTACT_LOOKUP_CHUNK = 90;

/**
 * Returns the subset of `contactIds` that belong to `accountId` (through
 * their contact list), keyed by id.
 */
export async function findContactsForAccount(
  accountId: string,
  contactIds: string[],
): Promise<Map<string, CallableContact>> {
  const unique = [...new Set(contactIds)];
  const found = new Map<string, CallableContact>();
  for (let i = 0; i < unique.length; i += CONTACT_LOOKUP_CHUNK) {
    const chunk = unique.slice(i, i + CONTACT_LOOKUP_CHUNK);
    const placeholders = chunk.map(() => '?').join(', ');
    const rows = await queryAll<CallableContact>(
      `SELECT c.id, c.name, c.phone_number, c.email, c.info
       FROM Contacts c
       JOIN ContactLists l ON c.list_id = l.id
       WHERE l.user_id = ? AND c.id IN (${placeholders})`,
      accountId,
      ...chunk,
    );
    for (const row of rows) found.set(row.id, row);
  }
  return found;
}
