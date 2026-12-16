/**
 * Contacts store optional profile fields (job, age, gender, location) as
 * `Key: value` lines appended to the free-text `info` column. These helpers
 * convert between that format and separate form fields.
 */

export interface ContactProfileFields {
  job: string;
  age: string;
  gender: string;
  location: string;
}

const KEYS = { Job: 'job', Age: 'age', Gender: 'gender', Location: 'location' } as const;
const LINE = /^(Job|Age|Gender|Location): (.*)/;

/** Free-text notes + profile fields → the stored `info` text. */
export function composeInfo(notes: string, fields: ContactProfileFields): string {
  const profile = [
    fields.job && `Job: ${fields.job}`,
    fields.age && `Age: ${fields.age}`,
    fields.gender && `Gender: ${fields.gender}`,
    fields.location && `Location: ${fields.location}`,
  ]
    .filter(Boolean)
    .join('\n');
  return [notes, profile].filter(Boolean).join('\n\n');
}

/** The stored `info` text → free-text notes + profile fields. */
export function parseInfo(info: string | null | undefined): {
  notes: string;
  fields: ContactProfileFields;
} {
  const fields: ContactProfileFields = { job: '', age: '', gender: '', location: '' };
  const notes: string[] = [];

  for (const line of (info || '').split('\n')) {
    const match = line.match(LINE);
    if (match) {
      fields[KEYS[match[1] as keyof typeof KEYS]] = match[2];
    } else {
      notes.push(line);
    }
  }

  return { notes: notes.join('\n').trim(), fields };
}
