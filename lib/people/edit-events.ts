/**
 * Reading and rewriting a person's birth and death the way the Gramps API
 * actually stores them.
 *
 * A person carries `event_ref_list` (references to Event rows) plus
 * `birth_ref_index` / `death_ref_index` — INTEGER INDEXES into that list,
 * with -1 meaning "none recorded". The event itself is a separate row that
 * points at a place by handle.
 *
 * Everything here is pure: given objects, return edited copies. The network
 * half lives in `lib/api/vital-events.ts`.
 */

import type { GrampsDateValue } from '@/lib/api/person-create'
import type { LunarDate } from '@/lib/home/amlich'
import { upsertLunarAttribute } from '@/lib/dates/lunar-attribute'
import { upsertObservanceAttribute, type Observance } from '@/lib/dates/remembrance'

export interface EventRefLike {
  _class?: string
  ref?: string
}

export interface PersonEventsLike {
  event_ref_list?: EventRefLike[]
  birth_ref_index?: number
  death_ref_index?: number
}

export type VitalKind = 'birth' | 'death'

/**
 * Handle of the person's birth/death event, or null when none is recorded.
 * Gramps writes -1 for "none"; an index past the end of the list is treated
 * the same rather than trusted.
 */
export function vitalEventHandle(
  person: PersonEventsLike | null | undefined,
  which: VitalKind
): string | null {
  const index = which === 'birth' ? person?.birth_ref_index : person?.death_ref_index
  if (typeof index !== 'number' || index < 0) return null
  return person?.event_ref_list?.[index]?.ref ?? null
}

/**
 * The person with a reference to a brand-new vital event APPENDED and the
 * matching index pointed at it. Appending — never inserting — keeps every
 * other index into the list (including the OTHER vital index) valid.
 */
export function withVitalEventRef<T extends PersonEventsLike>(
  person: T,
  which: VitalKind,
  eventHandle: string
): T {
  const refs = [...(person.event_ref_list ?? []), { _class: 'EventRef', ref: eventHandle }]
  const indexKey = which === 'birth' ? 'birth_ref_index' : 'death_ref_index'
  return { ...person, event_ref_list: refs, [indexKey]: refs.length - 1 } as T
}

export interface VitalEventEdits {
  /** New date; null clears the recorded one; undefined leaves it alone. */
  date?: GrampsDateValue | null
  /** New place handle; null clears; undefined leaves it alone. */
  place?: string | null
  /** Stated lunar date; null removes the attribute; undefined leaves it alone. */
  lunar?: LunarDate | null
  /**
   * Which calendar the anniversary follows; 'lunar' removes the attribute
   * (it is the default, not a stored value); undefined leaves it alone.
   */
  observance?: Observance
}

/**
 * The event with only date, place and the calendar attributes (stated lunar
 * date, observance) rewritten. Every other key — type, description,
 * citations, media — is carried through untouched, because
 * `PUT /api/events/{handle}` replaces the row.
 */
export function withEditedEvent<E extends Record<string, unknown>>(
  event: E,
  edits: VitalEventEdits
): E {
  const next: Record<string, unknown> = { ...event }
  if (edits.date !== undefined) {
    if (edits.date === null) delete next.date
    else next.date = edits.date
  }
  if (edits.place !== undefined) {
    if (edits.place === null) delete next.place
    else next.place = edits.place
  }
  if (edits.lunar !== undefined) {
    const attributes = upsertLunarAttribute(next.attribute_list, edits.lunar)
    if (attributes.length) next.attribute_list = attributes
    else delete next.attribute_list
  }
  if (edits.observance !== undefined) {
    const attributes = upsertObservanceAttribute(next.attribute_list, edits.observance)
    if (attributes.length) next.attribute_list = attributes
    else delete next.attribute_list
  }
  return next as E
}
