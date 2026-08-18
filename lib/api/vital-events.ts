/**
 * Writing a person's birth and death back to the API.
 *
 * The two cases differ on the wire:
 *  - The event already exists → read it fresh, rewrite date/place, PUT. The
 *    person row is untouched.
 *  - No event yet → create one, then the PERSON must also be rewritten to
 *    reference it. This function creates the event and returns the patched
 *    person for the caller to PUT — keeping the person write in one place
 *    (`useUpdatePerson`) with its cache invalidation and toasts.
 *
 * A brand-new place named in the form is created first and referenced by
 * handle. Like the add-relative flow, a failure between steps leaves real,
 * linkable rows behind rather than half-rolled-back ones.
 */

import { apiClient } from './client'
import { createdIn, unwrap, type TransactionRecord } from './transactions'
import type { GrampsDateValue, PlaceValue } from './person-create'
import { lunarDateAttribute } from '@/lib/dates/lunar-attribute'
import { observanceAttribute, type Observance } from '@/lib/dates/remembrance'
import type { LunarDate } from '@/lib/home/amlich'
import {
  vitalEventHandle,
  withEditedEvent,
  withVitalEventRef,
  type PersonEventsLike,
  type VitalKind,
} from '@/lib/people/edit-events'

export async function fetchEvent(handle: string): Promise<Record<string, unknown>> {
  return unwrap(
    await apiClient.get<Record<string, unknown>>(`/api/events/${handle}`),
    'read the event'
  )
}

/** undefined = leave the recorded place alone; null = clear it. */
async function resolvePlaceEdit(
  place: PlaceValue | null | undefined,
  created: Map<string, string>
): Promise<string | null | undefined> {
  if (place === undefined) return undefined
  if (place === null) return null
  if (place.kind === 'existing') return place.handle
  const name = place.name.trim()
  if (!name) return null
  // Birth and death may both name the same brand-new place ("born and died
  // in Hanoi") — one submit must yield ONE Place row, matching the dedup
  // buildPersonObjects does on the add flow. Creations are remembered in the
  // map the caller shares across its saves (see SaveVitalEventArgs).
  const key = name.toLocaleLowerCase()
  const already = created.get(key)
  if (already) return already
  const txn = unwrap(
    await apiClient.post<TransactionRecord[]>('/api/places/', {
      _class: 'Place',
      name: { _class: 'PlaceName', value: name },
    }),
    'create the place'
  )
  const handle = createdIn(txn, 'Place').handle
  created.set(key, handle)
  return handle
}

export interface SaveVitalEventArgs<P extends PersonEventsLike> {
  person: P
  which: VitalKind
  /** New date; null clears the recorded one; undefined leaves it alone. */
  date?: GrampsDateValue | null
  /** Place from the form; null clears; undefined leaves alone. */
  place?: PlaceValue | null
  /** Stated lunar date; null removes it; undefined leaves it alone. */
  lunar?: LunarDate | null
  /** Anniversary calendar; 'lunar' removes the attribute; undefined leaves it alone. */
  observance?: Observance
  /**
   * New-place creations shared across the saves of one submit: pass the SAME
   * map to the birth and the death call and a place both name is created
   * once. Omitted, each call dedups only within itself.
   */
  newPlaces?: Map<string, string>
}

export type SaveVitalEventResult<P> =
  | { kind: 'unchanged' }
  | { kind: 'event-updated'; eventHandle: string }
  /** The event exists now, but the person still has to be PUT by the caller. */
  | { kind: 'event-created'; eventHandle: string; person: P }

export async function saveVitalEvent<P extends PersonEventsLike>(
  args: SaveVitalEventArgs<P>
): Promise<SaveVitalEventResult<P>> {
  const { person, which } = args
  const created = args.newPlaces ?? new Map<string, string>()
  const existing = vitalEventHandle(person, which)

  if (existing) {
    if (
      args.date === undefined &&
      args.place === undefined &&
      args.lunar === undefined &&
      args.observance === undefined
    ) {
      return { kind: 'unchanged' }
    }
    const placeEdit = await resolvePlaceEdit(args.place, created)
    const event = await fetchEvent(existing)
    unwrap(
      await apiClient.put<TransactionRecord[]>(
        `/api/events/${existing}`,
        withEditedEvent(event, {
          date: args.date,
          place: placeEdit,
          lunar: args.lunar,
          observance: args.observance,
        })
      ),
      'update the event'
    )
    return { kind: 'event-updated', eventHandle: existing }
  }

  if (!args.date && !args.place) return { kind: 'unchanged' }
  const placeEdit = await resolvePlaceEdit(args.place, created)
  if (!args.date && !placeEdit) return { kind: 'unchanged' }

  const attributes = [
    ...(args.lunar ? [lunarDateAttribute(args.lunar)] : []),
    ...(args.observance === 'solar' ? [observanceAttribute()] : []),
  ]
  const payload = {
    _class: 'Event',
    type: which === 'birth' ? 'Birth' : 'Death',
    ...(args.date ? { date: args.date } : {}),
    ...(attributes.length ? { attribute_list: attributes } : {}),
    ...(placeEdit ? { place: placeEdit } : {}),
  }
  const txn = unwrap(
    await apiClient.post<TransactionRecord[]>('/api/events/', payload),
    'create the event'
  )
  const record = createdIn(txn, 'Event')
  return {
    kind: 'event-created',
    eventHandle: record.handle,
    person: withVitalEventRef(person, which, record.handle),
  }
}
