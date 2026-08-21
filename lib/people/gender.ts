/**
 * Gender codes, as Gramps stores them.
 *
 *   0 = FEMALE   1 = MALE   2 = UNKNOWN   3 = OTHER
 *
 * (`gramps.gen.lib.Person.FEMALE == 0` — verified against the running
 * database, not guessed.) The charts always used this mapping; the forms,
 * labels and filters used `0 = Unknown, 2 = Female` instead, so a woman read
 * as "Unknown" everywhere outside the tree — and picking "Female" in the
 * edit form wrote 2, which Gramps reads back as *unknown*. Silent corruption
 * of the one field a family is most likely to correct.
 *
 * One table, imported everywhere, so the two conventions cannot drift apart
 * again.
 */

import { t } from '@/lib/i18n'

export const FEMALE = 0
export const MALE = 1
export const UNKNOWN = 2
export const OTHER = 3

export type GenderCode = 0 | 1 | 2 | 3

/** Narrow a number off the wire to a code a form can hold. */
export function toGenderCode(value?: number): GenderCode {
  return value === FEMALE || value === MALE || value === UNKNOWN || value === OTHER
    ? value
    : UNKNOWN
}

// English keys — `genderLabel()` translates, and GENDER_OPTIONS' labels go
// through `t()` where they are rendered.
export const GENDER_LABEL: Record<number, string> = {
  [FEMALE]: 'Female',
  [MALE]: 'Male',
  [UNKNOWN]: 'Unknown',
  [OTHER]: 'Other',
}

/** Pickers list the two common answers first — this is a form, not a spec. */
export const GENDER_OPTIONS = [
  { value: MALE, label: 'Male' },
  { value: FEMALE, label: 'Female' },
  { value: UNKNOWN, label: 'Unknown' },
  { value: OTHER, label: 'Other' },
] as const

export function genderLabel(gender?: number): string {
  return t(GENDER_LABEL[gender ?? UNKNOWN] ?? 'Unknown')
}
