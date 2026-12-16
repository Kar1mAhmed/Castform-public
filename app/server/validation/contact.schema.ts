import { z } from 'zod';
import { isValidPhoneNumber } from 'libphonenumber-js';

/** Result of normalising a raw phone number string. */
export type PhoneNormalisation =
  | { ok: true; phone: string }
  | { ok: false; reason: string };

/**
 * Normalises a phone number to `+<digits>` and validates it.
 *
 * - trims whitespace and strips common separators (spaces, dashes, dots, parentheses)
 * - prefixes `+` when missing
 * - requires digits only after the `+`
 * - validates the number with libphonenumber-js
 */
export function normalisePhone(raw: string | null | undefined): PhoneNormalisation {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') return { ok: false, reason: 'Phone number is required' };

  let phone = trimmed.replace(/[\s\-().]/g, '');
  if (!phone.startsWith('+')) phone = `+${phone}`;

  if (!/^\+\d+$/.test(phone)) return { ok: false, reason: 'Invalid phone number format' };
  if (!isValidPhoneNumber(phone)) return { ok: false, reason: 'Invalid phone number' };

  return { ok: true, phone };
}

/** zod field that normalises and validates a phone number. */
const phoneNumber = z.string().transform((value, ctx) => {
  const result = normalisePhone(value);
  if (!result.ok) {
    ctx.addIssue({ code: 'custom', message: result.reason });
    return z.NEVER;
  }
  return result.phone;
});

/** Optional email: empty string / null / undefined all become `null`. */
const optionalEmail = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? null : val),
  z.string().trim().email().nullable(),
);

const optionalText = z
  .string()
  .nullish()
  .transform((val) => val ?? null);

/**
 * Upper bounds for bulk requests. They keep one request within D1's
 * per-invocation query limit (inserts are packed 16 rows per statement,
 * deletes 99 ids per statement) and the Worker's CPU/memory budget.
 */
export const MAX_BULK_IMPORT_CONTACTS = 5000;
export const MAX_BULK_DELETE_CONTACTS = 1000;

export const createContactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone_number: phoneNumber,
  list_id: z.number().int(),
  email: optionalEmail,
  info: optionalText,
});
export type CreateContactInput = z.infer<typeof createContactSchema>;

export const updateContactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone_number: phoneNumber,
  email: optionalEmail,
  info: optionalText,
});
export type UpdateContactInput = z.infer<typeof updateContactSchema>;

/**
 * Bulk import payload. Individual rows are validated leniently here and
 * checked one by one in the service, so a bad row is reported in
 * `ignoredContacts` instead of failing the whole import.
 */
export const bulkImportSchema = z.object({
  list_id: z.string().nonempty({ message: 'Contact list ID is required' }),
  contacts: z
    .array(
      z.object({
        name: z.string().min(1, 'Name is required'),
        phone_number: z.string(),
        email: z.string().nullish(),
        info: z.string().nullish(),
      }),
    )
    .max(MAX_BULK_IMPORT_CONTACTS, `At most ${MAX_BULK_IMPORT_CONTACTS} contacts can be imported at once`),
});
export type BulkImportInput = z.infer<typeof bulkImportSchema>;

export const bulkDeleteSchema = z.object({
  contactIds: z
    .array(z.string())
    .min(1, 'At least one contact ID is required')
    .max(MAX_BULK_DELETE_CONTACTS, `At most ${MAX_BULK_DELETE_CONTACTS} contacts can be deleted at once`),
  contactListId: z.union([z.string(), z.number()]),
});
export type BulkDeleteInput = z.infer<typeof bulkDeleteSchema>;

export const contactListSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
});
export type ContactListInput = z.infer<typeof contactListSchema>;

/** `listId` route param / query param: a positive integer. */
export const listIdSchema = z.coerce.number().int().positive();
