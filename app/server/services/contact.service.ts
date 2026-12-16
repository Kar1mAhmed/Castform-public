import { checkUserCallEligibility } from '@/lib/billing';
import { ForbiddenError, NotFoundError } from '@/server/http';
import { logger } from '@/server/logger';
import * as contactRepo from '@/server/db/repositories/contact.repository';
import type { NewContact } from '@/server/db/repositories/contact.repository';
import * as contactListRepo from '@/server/db/repositories/contact-list.repository';
import { getOwnedList } from '@/server/services/contact-list.service';
import {
  normalisePhone,
  type BulkDeleteInput,
  type BulkImportInput,
  type CreateContactInput,
  type UpdateContactInput,
} from '@/server/validation/contact.schema';
import type { Contact } from '@/lib/types';

const CONTACT_NOT_FOUND = 'Contact not found or access denied';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface IgnoredContact {
  name: string;
  reason: string;
}

export interface BulkImportResult {
  success: boolean;
  added: number;
  ignored: number;
  errors: string[];
  ignoredContacts: IgnoredContact[];
}

/**
 * Creating contacts requires a billing state that allows calls. Throws 403
 * with the eligibility details otherwise.
 */
async function assertCanCreateContacts(accountId: string): Promise<void> {
  const eligibility = await checkUserCallEligibility(accountId);
  if (!eligibility.canMakeCall) {
    throw new ForbiddenError('Creating contact failed, make sure you have a valid subscription', {
      reason: eligibility.reason,
      currentUsage: eligibility.currentUsage,
      usageLimit: eligibility.thresholdAmount,
      subscriptionStatus: eligibility.subscriptionStatus,
    });
  }
}

export async function listContacts(accountId: string, listId: string): Promise<Contact[]> {
  await getOwnedList(accountId, listId);
  return contactRepo.listByList(listId);
}

export async function createContact(accountId: string, input: CreateContactInput): Promise<void> {
  await assertCanCreateContacts(accountId);
  await getOwnedList(accountId, input.list_id);
  await contactRepo.create(input.list_id, {
    name: input.name,
    phone_number: input.phone_number,
    email: input.email,
    info: input.info,
  });
}

export async function updateContact(accountId: string, contactId: string, input: UpdateContactInput): Promise<void> {
  const changed = await contactRepo.updateOwned(contactId, accountId, {
    name: input.name,
    phone_number: input.phone_number,
    email: input.email,
    info: input.info,
  });
  if (changed === 0) throw new NotFoundError(CONTACT_NOT_FOUND);
}

export async function deleteContact(accountId: string, contactId: string): Promise<void> {
  const deleted = await contactRepo.deleteOwned(contactId, accountId);
  if (deleted === 0) throw new NotFoundError(CONTACT_NOT_FOUND);
}

/** Deletes several contacts from one list owned by `accountId`. */
export async function bulkDeleteContacts(
  accountId: string,
  input: BulkDeleteInput,
): Promise<{ success: true; deletedCount: number }> {
  const list = await contactListRepo.findOwned(input.contactListId, accountId);
  if (!list) throw new ForbiddenError('Contact list not found or access denied');

  const deletedCount = await contactRepo.deleteManyFromList(input.contactListId, input.contactIds);
  return { success: true, deletedCount };
}

/**
 * Validates one imported row. Returns the normalised contact, or the reason
 * the row is ignored.
 */
function prepareImportRow(row: BulkImportInput['contacts'][number]): NewContact | IgnoredContact {
  const phone = normalisePhone(row.phone_number);
  if (!phone.ok) return { name: row.name, reason: phone.reason };

  let email: string | null = null;
  const rawEmail = row.email?.trim();
  if (rawEmail) {
    if (!EMAIL_PATTERN.test(rawEmail)) return { name: row.name, reason: 'Invalid email format' };
    email = rawEmail;
  }

  return {
    name: row.name.trim(),
    phone_number: phone.phone,
    email,
    info: row.info?.trim() || null,
  };
}

/**
 * Imports contacts into a list: validates and normalises each row, skips
 * phone numbers that are already in the list or repeated in the file,
 * reports
 * every skipped row, and inserts the rest in one atomic batch.
 */
export async function bulkImportContacts(accountId: string, input: BulkImportInput): Promise<BulkImportResult> {
  await assertCanCreateContacts(accountId);
  await getOwnedList(accountId, input.list_id);

  const toInsert: NewContact[] = [];
  const ignoredContacts: IgnoredContact[] = [];
  // Phone numbers already in the list or earlier in this import.
  const seenPhones = await contactRepo.phoneNumbersInList(input.list_id);

  for (const row of input.contacts) {
    const prepared = prepareImportRow(row);
    if ('reason' in prepared) {
      ignoredContacts.push(prepared);
    } else if (seenPhones.has(prepared.phone_number)) {
      ignoredContacts.push({ name: row.name, reason: 'Duplicate phone number' });
    } else {
      seenPhones.add(prepared.phone_number);
      toInsert.push(prepared);
    }
  }

  const errors: string[] = [];
  let added = 0;
  if (toInsert.length > 0) {
    try {
      await contactRepo.createMany(input.list_id, toInsert);
      added = toInsert.length;
    } catch (error) {
      logger.error('Bulk contact insert failed', error);
      errors.push('Failed to insert some contacts');
    }
  }

  return { success: true, added, ignored: ignoredContacts.length, errors, ignoredContacts };
}
