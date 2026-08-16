/**
 * Creating a person together with everything the family knows about them —
 * birth, death, places, a first note — in ONE write.
 *
 * `POST /api/objects/` accepts a list of new objects and commits them as a
 * single transaction, with handles minted client-side (this is how the
 * official gramps-web frontend creates people — see its
 * GrampsjsNewPersonMixin). One request means no half-created person: either
 * the person, their events, their places and their note all land, or none
 * do.
 *
 * Wire formats worth spelling out, because they are easy to get wrong:
 *  - `dateval` is [day, month, year, slash] — day FIRST. Zero means
 *    "not given", so a bare year is [0, 0, 1952, false].
 *  - `sortval` is a Julian day number, not a Unix timestamp.
 *  - Events point at places by handle; the place can be a brand-new object
 *    in the same transaction.
 */

import { apiClient } from './client'
import { createdIn, unwrap, type TransactionRecord } from './transactions'
import { lunarDateAttribute } from '@/lib/dates/lunar-attribute'
import type { LunarDate } from '@/lib/home/amlich'
import type { GenderCode } from '@/lib/people/gender'

export interface CreatedPerson {
  handle: string
  grampsId: string
}

/** A place the user picked from the tree, or one they named for the first time. */
export type PlaceValue =
  | { kind: 'existing'; handle: string; label: string }
  | { kind: 'new'; name: string }

/** One of Gramps' fuzzy dates, already in wire shape. */
export interface GrampsDateValue {
  _class: 'Date'
  calendar: number
  modifier: number
  quality: number
  dateval: (number | boolean)[]
  sortval: number
  text?: string
}

export interface LifeEventInput {
  date?: GrampsDateValue
  place?: PlaceValue
  /** The lunar date as the family stated it, when entered in lunar mode. */
  lunar?: LunarDate
}

export interface DetailedPersonInput {
  given: string
  surname: string
  gender: GenderCode
  /** "Tí", "Bé" — the name the family actually uses. */
  nickname?: string
  /** The given name they were called by, when it differs. */
  callName?: string
  title?: string
  suffix?: string
  privateRecord?: boolean
  birth?: LifeEventInput
  death?: LifeEventInput
  /** A first note for their page — whatever the family knows so far. */
  note?: string
}

const trimmed = (value?: string): string | undefined => {
  const v = value?.trim()
  return v ? v : undefined
}

/**
 * A v4 UUID for a row we're about to create.
 *
 * `crypto.randomUUID` only exists in a SECURE CONTEXT — HTTPS or localhost.
 * Reaching this stack over the LAN (`http://192.168.x.x:3000`, which is how a
 * family would open it on their phones) leaves it undefined, so falling back
 * to `getRandomValues` keeps adding people working there. Uniqueness is all
 * that's asked of these handles.
 */
function newHandle(): string {
  const webCrypto = globalThis.crypto
  if (typeof webCrypto?.randomUUID === 'function') return webCrypto.randomUUID()

  const bytes = new Uint8Array(16)
  webCrypto.getRandomValues(bytes)
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40 // version 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80 // variant 10xx
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * Build the object list for one detailed person. Exported for tests; use
 * `createDetailedPerson` to actually write it.
 */
export function buildPersonObjects(
  input: DetailedPersonInput,
  makeHandle: () => string = newHandle
): Record<string, unknown>[] {
  const isPrivate = !!input.privateRecord
  const objects: Record<string, unknown>[] = []

  // Birth and death may name the same brand-new place ("born and died in
  // Làng Sen") — that must become one Place row, not two.
  const newPlaces = new Map<string, string>()
  const placeHandle = (place?: PlaceValue): string | undefined => {
    if (!place) return undefined
    if (place.kind === 'existing') return place.handle
    const name = trimmed(place.name)
    if (!name) return undefined
    const key = name.toLocaleLowerCase()
    const existing = newPlaces.get(key)
    if (existing) return existing
    const handle = makeHandle()
    newPlaces.set(key, handle)
    objects.push({
      _class: 'Place',
      handle,
      name: { _class: 'PlaceName', value: name },
    })
    return handle
  }

  const eventRefs: { _class: 'EventRef'; ref: string }[] = []
  const pushEvent = (type: 'Birth' | 'Death', life?: LifeEventInput): number | undefined => {
    const place = placeHandle(life?.place)
    if (!life?.date && !place) return undefined
    const handle = makeHandle()
    objects.push({
      _class: 'Event',
      handle,
      type,
      ...(life?.date ? { date: life.date } : {}),
      ...(life?.lunar ? { attribute_list: [lunarDateAttribute(life.lunar)] } : {}),
      ...(place ? { place } : {}),
      private: isPrivate,
    })
    return eventRefs.push({ _class: 'EventRef', ref: handle }) - 1
  }

  const birthIndex = pushEvent('Birth', input.birth)
  const deathIndex = pushEvent('Death', input.death)

  const noteText = trimmed(input.note)
  let noteHandle: string | undefined
  if (noteText) {
    noteHandle = makeHandle()
    objects.push({
      _class: 'Note',
      handle: noteHandle,
      text: { _class: 'StyledText', string: noteText },
      type: 'Person Note',
      private: isPrivate,
    })
  }

  const surname = trimmed(input.surname)
  const person: Record<string, unknown> = {
    _class: 'Person',
    handle: makeHandle(),
    gender: input.gender,
    private: isPrivate,
    primary_name: {
      _class: 'Name',
      first_name: input.given.trim(),
      surname_list: surname ? [{ _class: 'Surname', surname }] : [],
      ...(trimmed(input.callName) ? { call: trimmed(input.callName) } : {}),
      ...(trimmed(input.nickname) ? { nick: trimmed(input.nickname) } : {}),
      ...(trimmed(input.title) ? { title: trimmed(input.title) } : {}),
      ...(trimmed(input.suffix) ? { suffix: trimmed(input.suffix) } : {}),
    },
    ...(eventRefs.length ? { event_ref_list: eventRefs } : {}),
    ...(birthIndex !== undefined ? { birth_ref_index: birthIndex } : {}),
    ...(deathIndex !== undefined ? { death_ref_index: deathIndex } : {}),
    ...(noteHandle ? { note_list: [noteHandle] } : {}),
  }

  // Person first, dependencies after — matching the official frontend; the
  // server commits the whole list at once, so order carries no meaning.
  return [person, ...objects]
}

export async function createDetailedPerson(input: DetailedPersonInput): Promise<CreatedPerson> {
  if (!input.given.trim() && !input.surname.trim()) {
    throw new Error('A name is needed')
  }

  const objects = buildPersonObjects(input)
  const txn = unwrap(
    await apiClient.post<TransactionRecord[]>('/api/objects/', objects),
    'create the person'
  )
  const record = createdIn(txn, 'Person')
  return {
    handle: record.handle,
    grampsId: String((record.new as { gramps_id?: string } | null)?.gramps_id ?? ''),
  }
}
