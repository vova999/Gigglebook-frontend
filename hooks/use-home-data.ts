/**
 * Gramps-derived data for the Living Home: people cache, giỗ candidates
 * (from raw death events), living strip, quiet to-dos, on-this-day,
 * photo count.
 *
 * Every one of these reports emptiness as emptiness. They used to hand a
 * caller nothing and let it substitute design sample content, which meant a
 * tree with no death dates grew a sample ancestor and a tree with nothing on
 * today grew a sample anniversary — invented family history, printed as
 * fact. A section with no data now says it has none.
 */

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import { peopleApi, getPersonName } from '@/lib/api/people'
import { extractYMD, extractYear } from '@/lib/home/gramps-dates'
import { statedLunarOf } from '@/lib/dates/lunar-attribute'
import { observanceOf } from '@/lib/dates/remembrance'
import { deriveGioCandidates, type DeathRecord, type GioCandidate } from '@/lib/home/gio'
import { deriveQuietTodos, type QuietTodo } from '@/lib/home/quiet-todo'
import { personPortrait, type Portrait } from '@/lib/people/portrait'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'
import { isUnnamed } from '@/lib/people/person-name'

/**
 * One cached fetch of the whole (family-sized) people list.
 *
 * No `pageSize`: `getPeople` now pairs a page size with `page=1`, so asking
 * for 500 is a real cap rather than the no-op the server used to make of it.
 * Every consumer below reads the list as if it were the whole tree — a cap
 * would silently reduce giỗ candidates, the composer's person tagger and the
 * handle→name map to an arbitrary first slice, with no error anywhere.
 */
export function useAllPeopleForHome() {
  return useQuery({
    queryKey: ['people', 'home-all'],
    queryFn: () => peopleApi.getPeople(),
    staleTime: 5 * 60 * 1000,
  })
}

export interface TaggablePerson {
  handle: string
  name: string
}

/** People available to tag a memory to (the composer's "who is this about?"). */
export function useTaggablePeople(): { people: TaggablePerson[]; isLoading: boolean } {
  const query = useAllPeopleForHome()
  const people = useMemo<TaggablePerson[]>(() => {
    const list = query.data?.data ?? []
    return list
      .filter((p) => p.handle)
      .map((p) => ({ handle: p.handle as string, name: getPersonName(p) }))
      .filter((p) => !isUnnamed(p.name))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [query.data])
  return { people, isLoading: query.isLoading }
}

/**
 * Resolve a person handle → their photograph, from the cached people list.
 *
 * This is how a member who has claimed their place in the gia phả gets a
 * face on their posts without uploading a second copy of a picture the tree
 * already holds — and how that face stays current when the tree's does.
 */
export function useHandlePortraits(): (handle?: string | null) => Portrait | null {
  const query = useAllPeopleForHome()
  return useMemo(() => {
    const map = new Map<string, Portrait>()
    for (const person of query.data?.data ?? []) {
      const portrait = personPortrait(person)
      if (person.handle && portrait) map.set(person.handle, portrait)
    }
    return (handle?: string | null) => (handle ? (map.get(handle) ?? null) : null)
  }, [query.data])
}

/** Resolve a person handle → display name, from the cached people list. */
export function useHandleNames(): (handle: string) => string {
  const query = useAllPeopleForHome()
  return useMemo(() => {
    const map = new Map<string, string>()
    for (const person of query.data?.data ?? []) {
      if (person.handle) map.set(person.handle, getPersonName(person))
    }
    return (handle: string) => map.get(handle) ?? t('Someone in the family')
  }, [query.data])
}

function isDeathType(type: unknown): boolean {
  if (typeof type === 'string') return type === 'Death'
  if (type && typeof type === 'object') {
    const t = type as Record<string, unknown>
    return t.string === 'Death' || t.value === 13
  }
  return false
}

interface RawEvent {
  handle?: string
  date?: unknown
  type?: unknown
  attribute_list?: unknown
  backlinks?: { person?: string[] }
  profile?: {
    type?: string
    date?: string
    place?: string | { name?: string }
    summary?: string
  }
  description?: string
}

/**
 * Raw death events (dateval quadruples — no locale parsing) + person
 * backlinks, joined with the people cache for names.
 */
function useDeathRecords() {
  const peopleQuery = useAllPeopleForHome()

  const eventsQuery = useQuery({
    queryKey: ['events', 'deaths-raw'],
    queryFn: async () => {
      const response = await apiClient.get<RawEvent[]>(
        '/api/events/?keys=handle,date,type,attribute_list,backlinks&backlinks=1&pagesize=2000'
      )
      if ('data' in response && Array.isArray(response.data)) {
        return response.data
      }
      throw new Error('error' in response ? response.error : t('Failed to fetch events'))
    },
    staleTime: 5 * 60 * 1000,
  })

  const records = useMemo<DeathRecord[]>(() => {
    const events = eventsQuery.data
    const people = peopleQuery.data?.data
    if (!events || !people) return []

    const byHandle = new Map<string, Person>()
    for (const person of people) {
      if (person.handle) byHandle.set(person.handle, person)
    }

    const result: DeathRecord[] = []
    for (const event of events) {
      if (!isDeathType(event.type)) continue
      const ymd = extractYMD(event.date)
      if (!ymd || !ymd.y || !ymd.m || !ymd.d) continue
      const personHandle = event.backlinks?.person?.[0]
      if (!personHandle) continue
      const person = byHandle.get(personHandle)
      if (!person) continue
      result.push({
        personHandle,
        name: getPersonName(person),
        y: ymd.y,
        m: ymd.m,
        d: ymd.d,
        statedLunar: statedLunarOf(event.attribute_list),
        observance: observanceOf(event.attribute_list),
        portrait: personPortrait(person),
      })
    }
    return result
  }, [eventsQuery.data, peopleQuery.data])

  return {
    records,
    isLoading: eventsQuery.isLoading || peopleQuery.isLoading,
    isError: eventsQuery.isError,
  }
}

/** Upcoming giỗ candidates (solar anniversaries), soonest first. */
export function useGioCandidates(horizonDays: number = 120) {
  const { records, isLoading, isError } = useDeathRecords()
  const candidates = useMemo<GioCandidate[]>(
    () => deriveGioCandidates(records, new Date(), horizonDays),
    [records, horizonDays]
  )
  return { candidates, isLoading, isError }
}

export interface StripPerson {
  handle?: string
  name: string
  kin: string
  years: string
  alive: boolean
  sepia: number
}

function personYears(person: Person): { years: string; alive: boolean } {
  const birthY = extractYear(person.profile?.birth?.date)
  const deathY = extractYear(person.profile?.death?.date)
  const alive = deathY == null
  if (birthY && deathY) return { years: `${birthY}–${String(deathY).slice(2)}`, alive }
  if (birthY) return { years: `${birthY}—`, alive }
  if (deathY) return { years: `–${deathY}`, alive }
  return { years: '', alive }
}

function birthPlace(person: Person): string {
  const place = (person.profile?.birth as { place?: string | { name?: string } } | undefined)
    ?.place
  if (typeof place === 'string') return place
  if (place && typeof place === 'object' && typeof place.name === 'string') return place.name
  return ''
}

/**
 * Up to 7 people for "Around the table": the two earliest-born deceased
 * (the ancestors, shown sepia) then the earliest-born living. Empty array
 * when the tree has no usable people.
 */
export function useLivingStrip(): { people: StripPerson[]; isLoading: boolean } {
  const peopleQuery = useAllPeopleForHome()

  const strip = useMemo<StripPerson[]>(() => {
    const people = peopleQuery.data?.data
    if (!people || people.length === 0) return []

    const candidates = people
      .map((person) => {
        const name = getPersonName(person)
        if (isUnnamed(name)) return null
        const { years, alive } = personYears(person)
        const birthY = extractYear(person.profile?.birth?.date)
        return {
          handle: person.handle,
          name,
          kin: birthPlace(person),
          years,
          alive,
          sepia: alive ? 0.06 : 0.45,
          birthY: birthY ?? Number.MAX_SAFE_INTEGER,
        }
      })
      .filter((p): p is NonNullable<typeof p> => p !== null)
      .sort((a, b) => a.birthY - b.birthY)

    const deceased = candidates.filter((p) => !p.alive).slice(0, 2)
    const living = candidates.filter((p) => p.alive)
    const picked = [...deceased, ...living].slice(0, 7)
    if (picked.length < 7) {
      const rest = candidates.filter((p) => !picked.includes(p))
      picked.push(...rest.slice(0, 7 - picked.length))
    }
    return picked.map(({ birthY: _birthY, ...p }) => p)
  }, [peopleQuery.data])

  return { people: strip, isLoading: peopleQuery.isLoading }
}

/** Open questions derived from gaps in the record. */
export function useQuietTodos(max: number = 3): { todos: QuietTodo[]; isLoading: boolean } {
  const peopleQuery = useAllPeopleForHome()
  const todos = useMemo(
    () => deriveQuietTodos(peopleQuery.data?.data ?? [], max),
    [peopleQuery.data, max]
  )
  return { todos, isLoading: peopleQuery.isLoading }
}

export interface OnThisDayItem {
  caption: string
  metaLabel: string
  /** Whose day this was, when the event names one person. */
  personHandle?: string
  /** That person's photograph, when the tree holds one. */
  portrait?: Portrait
}

/**
 * Something that happened on today's month/day in an earlier year
 * (Gramps Web supports wildcard-year date filters).
 *
 * Returns null when the record has nothing for today — and the caller says
 * so. There is no sample day: an invented anniversary in the one panel whose
 * whole claim is "this happened to your family" is the worst place in the
 * app to make something up.
 *
 * The photograph is the subject's own portrait, not a mood image. Most days
 * there won't be one, and the card drops its frame rather than fill it with
 * a gradient standing in for a photo nobody has scanned yet.
 */
export function useOnThisDay(): { item: OnThisDayItem | null; isLoading: boolean } {
  const now = new Date()
  const m = now.getMonth() + 1
  const d = now.getDate()
  const peopleQuery = useAllPeopleForHome()

  const query = useQuery({
    queryKey: ['events', 'on-this-day', m, d],
    queryFn: async () => {
      const response = await apiClient.get<RawEvent[]>(
        `/api/events/?dates=*/${m}/${d}&profile=all&locale=en&sort=-date&backlinks=1&pagesize=10`
      )
      if ('data' in response && Array.isArray(response.data)) {
        return response.data
      }
      throw new Error('error' in response ? response.error : t('Failed to fetch events'))
    },
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })

  const item = useMemo<OnThisDayItem | null>(() => {
    const events = query.data
    if (!events) return null
    const currentYear = new Date().getFullYear()

    const byHandle = new Map<string, Person>()
    for (const person of peopleQuery.data?.data ?? []) {
      if (person.handle) byHandle.set(person.handle, person)
    }

    // A day with a face on it is worth more than the most recent day, so
    // the first event whose subject has a photograph wins outright; the
    // newest usable one is held back in case none does.
    let fallback: OnThisDayItem | null = null

    for (const event of events) {
      const year = extractYear(event.profile?.date ?? event.date)
      if (!year || year >= currentYear) continue
      const yearsAgo = currentYear - year

      const place = event.profile?.place
      const placeName =
        typeof place === 'string' ? place : place && typeof place === 'object' ? place.name : ''
      const caption =
        event.profile?.summary ||
        event.description ||
        [event.profile?.type, placeName].filter(Boolean).join(' · ')
      if (!caption) continue

      const personHandle = event.backlinks?.person?.[0]
      const portrait = personPortrait(personHandle ? byHandle.get(personHandle) : null)
      const built: OnThisDayItem = {
        caption: t('{caption}, hôm nay năm {year}.', { caption, year }),
        metaLabel:
          yearsAgo === 1 ? t('· 1 year ago') : t('· {n} years ago', { n: yearsAgo }),
        personHandle,
        portrait: portrait ?? undefined,
      }
      if (portrait) return built
      fallback ??= built
    }
    return fallback
  }, [query.data, peopleQuery.data])

  return { item, isLoading: query.isLoading || peopleQuery.isLoading }
}

/** Total media count (sidebar "Photos" badge). Null when unavailable. */
export function usePhotosCount(): number | null {
  const query = useQuery({
    queryKey: ['media', 'home-count'],
    queryFn: async () => {
      const response = await apiClient.get<unknown[]>('/api/media/?keys=handle&pagesize=1')
      if ('data' in response) {
        const total = (response as { totalCount?: number }).totalCount
        return typeof total === 'number' ? total : null
      }
      return null
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  })
  return query.data ?? null
}
