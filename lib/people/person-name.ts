/**
 * A person's name, from whichever shape the API happened to return.
 *
 * Three shapes exist, and which one you get depends on the query:
 *
 *  - `primary_name` — always present on a person object; the Gramps Name,
 *    with the surname inside a `surname_list`.
 *  - `profile.name_given` / `name_surname` / `name_display` — only when the
 *    request asked for `?profile=…`.
 *  - flat `name_given` / `name_surname` — our own TS type's idea; a handful
 *    of endpoints return them.
 *
 * The giỗ calendar fetched `keys=handle,profile,primary_name` WITHOUT a
 * `profile=` parameter, so it got only `primary_name` — which the old
 * composer ignored, and every ancestor in the calendar was "Unknown".
 *
 * Order is **surname first** (Nguyễn Ngọc Tú), the Vietnamese convention and
 * the one the tree already uses. Gramps' own `name_display` puts a comma in
 * ("Nguyễn, Ngọc Tú", and a stray leading ", " for anyone with no surname),
 * so it is used only as a last resort, comma normalised away.
 */

import { t } from '@/lib/i18n'

export interface NameSources {
  name_given?: string
  name_surname?: string
  name_suffix?: string
  primary_name?: {
    first_name?: string
    suffix?: string
    surname_list?: Array<{ surname?: string }>
  }
  profile?: {
    name_given?: string
    name_surname?: string
    name_display?: string
  }
}

const clean = (value?: string | null): string => (value ?? '').trim()

/**
 * What a person with no recorded name is called. Kept as its own export
 * because several callers test for it ("skip the nameless") — comparing
 * against a translated string by hand is how that check quietly stops
 * working in the other language.
 */
export const UNNAMED = 'Unknown'

/** True when `personName` had nothing to work with. */
export function isUnnamed(name: string): boolean {
  return !name || name === UNNAMED || name === t(UNNAMED)
}

/** "Nguyễn, Ngọc Tú" → "Nguyễn Ngọc Tú"; ", محمد" → "محمد". */
function withoutCommas(display: string): string {
  return display
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
}

export function personName(person: NameSources | null | undefined): string {
  if (!person) return t(UNNAMED)

  const given =
    clean(person.name_given) ||
    clean(person.profile?.name_given) ||
    clean(person.primary_name?.first_name)
  const surname =
    clean(person.name_surname) ||
    clean(person.profile?.name_surname) ||
    clean(person.primary_name?.surname_list?.[0]?.surname)
  const suffix = clean(person.name_suffix) || clean(person.primary_name?.suffix)

  const composed = [surname, given, suffix].filter(Boolean).join(' ')
  if (composed) return composed

  const display = withoutCommas(clean(person.profile?.name_display))
  return display || t(UNNAMED)
}
