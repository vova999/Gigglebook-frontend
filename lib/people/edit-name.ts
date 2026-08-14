/**
 * Reading and writing a person's name the way the Gramps API actually
 * stores it.
 *
 * On the wire a person's name is `primary_name` — a Gramps Name object whose
 * surname lives in a `surname_list` (a list, because Spanish and Portuguese
 * names carry two, and Vietnamese records sometimes carry a maiden name
 * alongside). The flat `name_given` / `name_surname` fields appear only in
 * the optional `profile` section, never on the object itself.
 *
 * And `PUT /api/people/{handle}` REPLACES the record: it validates the body
 * against the full Gramps schema and writes what it is given. Sending only
 * the changed fields fails validation — and if it didn't, it would drop the
 * person's events, families, notes and citations. So an edit is always
 * read-modify-write: take the object we fetched, change the few fields the
 * form owns, send the whole thing back.
 */

import { toGenderCode, type GenderCode } from '@/lib/people/gender'

export interface GrampsSurname {
  surname?: string
  prefix?: string
  primary?: boolean
  connector?: string
  origintype?: string
}

export interface GrampsName {
  first_name?: string
  suffix?: string
  nick?: string
  call?: string
  title?: string
  surname_list?: GrampsSurname[]
}

export interface NameEdits {
  name_given?: string
  name_surname?: string
  name_prefix?: string
  name_suffix?: string
  name_nick?: string
  name_call?: string
  name_title?: string
  gender?: GenderCode
  private?: boolean
}

export interface PersonLike {
  gender?: number
  private?: boolean
  primary_name?: GrampsName
}

export function primaryName(person: PersonLike | null | undefined): GrampsName | undefined {
  return person?.primary_name
}

/** The form's view of a person: what the fields should show on load. */
export function nameFields(person: PersonLike | null | undefined): Required<NameEdits> {
  const name = primaryName(person)
  const surname = name?.surname_list?.[0]
  return {
    name_given: name?.first_name ?? '',
    name_surname: surname?.surname ?? '',
    name_prefix: surname?.prefix ?? '',
    name_suffix: name?.suffix ?? '',
    name_nick: name?.nick ?? '',
    name_call: name?.call ?? '',
    name_title: name?.title ?? '',
    gender: toGenderCode(person?.gender),
    private: person?.private ?? false,
  }
}

/**
 * The edited person, ready to PUT. Everything the form does not own — every
 * other key on the object, the rest of the Name, and any surname beyond the
 * first — is carried through untouched.
 */
export function withEditedName<T extends PersonLike>(person: T, edits: NameEdits): T {
  const name = person.primary_name ?? {}
  const [first, ...rest] = name.surname_list ?? []

  const surname: GrampsSurname = {
    // A person with no surname row yet gets one that looks like every other:
    // primary, with the empty strings Gramps writes for unset fields.
    connector: '',
    origintype: '',
    primary: true,
    ...first,
    surname: edits.name_surname ?? first?.surname ?? '',
    prefix: edits.name_prefix ?? first?.prefix ?? '',
  }

  return {
    ...person,
    gender: edits.gender ?? person.gender,
    private: edits.private ?? person.private ?? false,
    primary_name: {
      ...name,
      first_name: edits.name_given ?? name.first_name ?? '',
      suffix: edits.name_suffix ?? name.suffix ?? '',
      nick: edits.name_nick ?? name.nick ?? '',
      call: edits.name_call ?? name.call ?? '',
      title: edits.name_title ?? name.title ?? '',
      surname_list: [surname, ...rest],
    },
  } as T
}
