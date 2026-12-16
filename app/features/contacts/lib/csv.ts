import type { ImportedContact } from '../api';

const NAME_HEADERS = ['name', 'full name', 'fullname', 'contact name', 'first name'];
const PHONE_HEADERS = ['phone', 'phone number', 'phonenumber', 'mobile', 'cell', 'telephone'];
const EMAIL_HEADERS = ['email', 'email address', 'emailaddress', 'e-mail'];

const clean = (value: string) => value.trim().replace(/"/g, '');
const titleCase = (header: string) =>
  header.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

/**
 * Parse a contacts CSV. Name, phone and email columns are required (header
 * names are matched loosely); every other column is appended to `info` as
 * `Header: value` lines. Rows missing a required value are skipped.
 *
 * @throws Error when a required column is missing.
 */
export function parseContactsCsv(csvText: string): ImportedContact[] {
  const lines = csvText.split('\n').filter((line) => line.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((header) => clean(header).toLowerCase());
  const nameIndex = headers.findIndex((h) => NAME_HEADERS.includes(h));
  const phoneIndex = headers.findIndex((h) => PHONE_HEADERS.includes(h));
  const emailIndex = headers.findIndex((h) => EMAIL_HEADERS.includes(h));

  if (nameIndex === -1 || phoneIndex === -1 || emailIndex === -1) {
    throw new Error('CSV must contain Name, Phone Number, and Email columns');
  }

  const contacts: ImportedContact[] = [];
  for (const line of lines.slice(1)) {
    const values = line.split(',').map(clean);
    if (values.length < headers.length) continue;

    const name = values[nameIndex];
    const phone = values[phoneIndex];
    const email = values[emailIndex];
    if (!name || !phone || !email) continue;

    const extra = headers
      .map((header, index) =>
        index !== nameIndex && index !== phoneIndex && index !== emailIndex && values[index]
          ? `${titleCase(header)}: ${values[index]}`
          : null,
      )
      .filter((entry): entry is string => entry !== null);

    contacts.push({
      name,
      phone_number: phone,
      email,
      ...(extra.length > 0 && { info: extra.join('\n') }),
    });
  }

  return contacts;
}
