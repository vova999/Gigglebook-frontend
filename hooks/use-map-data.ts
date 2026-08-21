'use client'

/**
 * Data for the map page: every place, joined with the events that happened
 * there and the people those events belong to.
 *
 * Data reality (probed against the live API): this tree has no Residence
 * events and no usable person addresses, so a true "lives here" count cannot
 * be derived. What we CAN say honestly per place: which events happened there,
 * who they involved, and which of those people are living ("roots here").
 * Residence events, if the family ever records them, are picked up
 * automatically as the strongest signal.
 */

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import { placeLabel, placeType } from '@/lib/api/places'
import type { Place } from '@/types/models'
import { t } from '@/lib/i18n'

// ── raw API shapes (keys-limited) ───────────────────────────────────────────

// Only the keys this hook asks for. `name`/`place_type` have two spellings
// each in the wild, so they are read through the shared `placeLabel` /
// `placeType` accessors rather than unwrapped a second way here.
interface RawPlace {
  handle: string
  gramps_id?: string
  name?: { value?: string } | string
  title?: string
  lat?: string
  long?: string
  place_type?: { string?: string } | string
  placeref_list?: { ref: string }[]
}

interface RawEvent {
  handle: string
  gramps_id?: string
  place?: string
  type?: string | { string?: string }
  date?: { year?: number }
  description?: string
}

interface RawPerson {
  handle: string
  gramps_id?: string
  profile?: { name_given?: string; name_surname?: string }
  event_ref_list?: { ref: string; role?: string }[]
  death_ref_index?: number
  birth_ref_index?: number
}

interface RawFamily {
  handle: string
  father_handle?: string
  mother_handle?: string
  event_ref_list?: { ref: string }[]
}

// ── derived shapes the UI consumes ──────────────────────────────────────────

export interface PersonLite {
  handle: string
  name: string
}

export interface PlaceEventInfo {
  handle: string
  type: string
  year: number | null
  people: PersonLite[]
  description: string
}

export interface MapPlaceInfo {
  handle: string
  grampsId: string
  name: string
  placeType: string
  /** [lng, lat] for maplibre, or null when the place has no coordinates. */
  coords: [number, number] | null
  /** Enclosing places, inner → outer ("Đà Nẵng · Vietnam"). */
  hierarchy: string[]
  events: PlaceEventInfo[]
  /** Distinct people touched by events here. */
  peopleCount: number
  /** Living people with a non-death event here — their roots, not proven residence. */
  living: PersonLite[]
  /** True when the living signal comes from actual Residence events. */
  hasResidence: boolean
}

export interface MapData {
  isLoading: boolean
  isError: boolean
  places: MapPlaceInfo[]
  totals: { places: number; mapped: number; placedEvents: number }
}

// ── fetching ────────────────────────────────────────────────────────────────

async function fetchAll<T>(path: string): Promise<T[]> {
  const response = await apiClient.get<T[]>(path)
  if ('data' in response && Array.isArray(response.data)) return response.data
  throw new Error(('error' in response && response.error) || t('Failed to load map data'))
}

const STALE = 5 * 60_000

const DEATH_TYPES = new Set(['Death', 'Burial', 'Cremation'])
const RESIDENCE_TYPES = new Set(['Residence'])
/** Beyond this age with no death recorded, assume not living. */
const MAX_ASSUMED_AGE = 105

function eventTypeOf(event: RawEvent): string {
  return (typeof event.type === 'string' ? event.type : event.type?.string) || 'Event'
}

function personName(person: RawPerson): string {
  const name = [person.profile?.name_given, person.profile?.name_surname]
    .filter(Boolean)
    .join(' ')
  return name || person.gramps_id || t('Unknown')
}

function parseCoords(place: RawPlace): [number, number] | null {
  const lat = parseFloat(place.lat ?? '')
  const lng = parseFloat(place.long ?? '')
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  if (lat === 0 && lng === 0) return null
  return [lng, lat]
}

// ── the hook ────────────────────────────────────────────────────────────────

export function useMapData(): MapData {
  const placesQ = useQuery({
    queryKey: ['map', 'places'],
    queryFn: () =>
      fetchAll<RawPlace>(
        // `title` is fetched because `placeLabel` falls back to it for places
        // whose PlaceName is empty — without it they'd show as "P0012".
        '/api/places/?pagesize=5000&keys=handle,gramps_id,name,title,lat,long,place_type,placeref_list'
      ),
    staleTime: STALE,
  })
  const eventsQ = useQuery({
    queryKey: ['map', 'events'],
    queryFn: () =>
      fetchAll<RawEvent>(
        '/api/events/?pagesize=10000&keys=handle,gramps_id,place,type,date,description'
      ),
    staleTime: STALE,
  })
  const peopleQ = useQuery({
    queryKey: ['map', 'people'],
    queryFn: () =>
      fetchAll<RawPerson>(
        '/api/people/?pagesize=10000&keys=handle,gramps_id,profile,event_ref_list,death_ref_index,birth_ref_index&profile=self'
      ),
    staleTime: STALE,
  })
  const familiesQ = useQuery({
    queryKey: ['map', 'families'],
    queryFn: () =>
      fetchAll<RawFamily>(
        '/api/families/?pagesize=10000&keys=handle,father_handle,mother_handle,event_ref_list'
      ),
    staleTime: STALE,
  })

  const isLoading =
    placesQ.isLoading || eventsQ.isLoading || peopleQ.isLoading || familiesQ.isLoading
  const isError = placesQ.isError || eventsQ.isError || peopleQ.isError || familiesQ.isError

  const derived = useMemo(() => {
    const rawPlaces = placesQ.data
    const rawEvents = eventsQ.data
    const rawPeople = peopleQ.data
    const rawFamilies = familiesQ.data
    if (!rawPlaces || !rawEvents || !rawPeople || !rawFamilies) {
      return { places: [], totals: { places: 0, mapped: 0, placedEvents: 0 } }
    }

    const eventById = new Map<string, RawEvent>()
    for (const event of rawEvents) eventById.set(event.handle, event)

    // event handle → people it belongs to (person events + family couple events)
    const personById = new Map<string, RawPerson>()
    const eventPeople = new Map<string, RawPerson[]>()
    const attach = (eventHandle: string, person: RawPerson | undefined) => {
      if (!person) return
      const list = eventPeople.get(eventHandle)
      if (list) {
        if (!list.includes(person)) list.push(person)
      } else {
        eventPeople.set(eventHandle, [person])
      }
    }
    for (const person of rawPeople) {
      personById.set(person.handle, person)
      for (const ref of person.event_ref_list ?? []) attach(ref.ref, person)
    }
    for (const family of rawFamilies) {
      for (const ref of family.event_ref_list ?? []) {
        attach(ref.ref, family.father_handle ? personById.get(family.father_handle) : undefined)
        attach(ref.ref, family.mother_handle ? personById.get(family.mother_handle) : undefined)
      }
    }

    // Living heuristic: no death/burial recorded, and born within MAX_ASSUMED_AGE.
    const currentYear = new Date().getFullYear()
    const isLiving = (person: RawPerson): boolean => {
      if ((person.death_ref_index ?? -1) >= 0) return false
      const refs = person.event_ref_list ?? []
      let birthYear: number | null = null
      const birthIndex = person.birth_ref_index ?? -1
      if (birthIndex >= 0 && refs[birthIndex]) {
        const birthEvent = eventById.get(refs[birthIndex].ref)
        birthYear = birthEvent?.date?.year || null
      }
      for (const ref of refs) {
        const event = eventById.get(ref.ref)
        if (event && DEATH_TYPES.has(eventTypeOf(event))) return false
      }
      if (birthYear !== null && currentYear - birthYear > MAX_ASSUMED_AGE) return false
      return true
    }
    const livingCache = new Map<string, boolean>()
    const living = (person: RawPerson): boolean => {
      const cached = livingCache.get(person.handle)
      if (cached !== undefined) return cached
      const result = isLiving(person)
      livingCache.set(person.handle, result)
      return result
    }

    // Group placed events by place.
    const eventsByPlace = new Map<string, RawEvent[]>()
    let placedEvents = 0
    for (const event of rawEvents) {
      if (!event.place) continue
      placedEvents += 1
      const list = eventsByPlace.get(event.place)
      if (list) list.push(event)
      else eventsByPlace.set(event.place, [event])
    }

    // Enclosure chains ("Đà Nẵng · Vietnam"), cycle-guarded.
    const placeByHandle = new Map<string, RawPlace>()
    for (const place of rawPlaces) placeByHandle.set(place.handle, place)
    const hierarchyOf = (place: RawPlace): string[] => {
      const chain: string[] = []
      const seen = new Set<string>([place.handle])
      let ref = place.placeref_list?.[0]?.ref
      while (ref && !seen.has(ref) && chain.length < 6) {
        seen.add(ref)
        const parent = placeByHandle.get(ref)
        if (!parent) break
        chain.push(placeLabel(parent as unknown as Place))
        ref = parent.placeref_list?.[0]?.ref
      }
      return chain.filter(Boolean)
    }

    const places: MapPlaceInfo[] = rawPlaces.map((place) => {
      const placeEvents = eventsByPlace.get(place.handle) ?? []
      const peopleSeen = new Set<string>()
      const livingSeen = new Map<string, PersonLite>()
      let hasResidence = false

      const events: PlaceEventInfo[] = placeEvents.map((event) => {
        const type = eventTypeOf(event)
        const participants = eventPeople.get(event.handle) ?? []
        for (const person of participants) {
          peopleSeen.add(person.handle)
          // Death/burial here ≠ roots of the living; skip for the living tally.
          if (!DEATH_TYPES.has(type) && living(person)) {
            livingSeen.set(person.handle, { handle: person.handle, name: personName(person) })
          }
        }
        if (RESIDENCE_TYPES.has(type)) hasResidence = true
        return {
          handle: event.handle,
          type,
          year: event.date?.year || null,
          people: participants.map((p) => ({ handle: p.handle, name: personName(p) })),
          description: event.description ?? '',
        }
      })

      events.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))

      return {
        handle: place.handle,
        grampsId: place.gramps_id ?? '',
        name: placeLabel(place as unknown as Place) || t('Unnamed place'),
        placeType: placeType(place as unknown as Place),
        coords: parseCoords(place),
        hierarchy: hierarchyOf(place),
        events,
        peopleCount: peopleSeen.size,
        living: [...livingSeen.values()].sort((a, b) => a.name.localeCompare(b.name)),
        hasResidence,
      }
    })

    // Most-storied places first; unmapped places sink within equal activity.
    places.sort(
      (a, b) =>
        b.events.length - a.events.length ||
        Number(Boolean(b.coords)) - Number(Boolean(a.coords)) ||
        a.name.localeCompare(b.name)
    )

    return {
      places,
      totals: {
        places: places.length,
        mapped: places.filter((p) => p.coords).length,
        placedEvents,
      },
    }
  }, [placesQ.data, eventsQ.data, peopleQ.data, familiesQ.data])

  return { isLoading, isError, ...derived }
}
