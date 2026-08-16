/**
 * Cross-house giỗ: fetch death records from ANY house (active or not) with
 * that house's own token, so the remembrance calendar can merge all the
 * families one person belongs to. Only names + dates cross the boundary —
 * the memory content stays inside each house (docs/MULTI_TREE_DESIGN.md).
 */

import { getPersonName } from '@/lib/api/people'
import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { touchHouse, type HouseSession } from '@/lib/auth/sessions'
import { extractYMD } from '@/lib/home/gramps-dates'
import { statedLunarOf } from '@/lib/dates/lunar-attribute'
import { observanceOf } from '@/lib/dates/remembrance'
import type { DeathRecord, GioCandidate } from '@/lib/home/gio'
import type { Person } from '@/types/models'

/** A giỗ candidate tagged with the house it belongs to. */
export interface MergedGioEntry extends GioCandidate {
  houseId: string
  houseLabel: string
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
  date?: unknown
  type?: unknown
  attribute_list?: unknown
  backlinks?: { person?: string[] }
}

async function houseGet<T>(house: HouseSession, path: string, token: string): Promise<T> {
  const response = await fetch(`${house.serverUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    throw new Error(`House ${house.label}: HTTP ${response.status} on ${path}`)
  }
  return (await response.json()) as T
}

/**
 * People of one house as taggable {handle, name} pairs, fetched with its own
 * token. Used by the merged feed to resolve person anchors on posts from
 * non-active houses, and by the composer when a memory targets another
 * family. Sorted by name; unusable entries dropped.
 */
export async function fetchHousePeopleNames(
  house: HouseSession
): Promise<Array<{ handle: string; name: string }>> {
  const token = await ensureFreshHouseToken(house)
  if (!token) {
    throw new Error(`House ${house.label}: session expired`)
  }
  const people = await houseGet<Person[]>(
    house,
    '/api/people/?keys=handle,profile,primary_name&pagesize=2000',
    token
  )
  touchHouse(house.id)
  return people
    .filter((p) => p.handle)
    .map((p) => ({ handle: p.handle as string, name: getPersonName(p) }))
    .filter((p) => p.name && p.name !== 'Unknown')
    .sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Death records of one house, fetched with its own token. Throws when the
 * house is unreachable or its session is dead — the caller must surface
 * that loudly, never as a silently shorter calendar.
 */
export async function fetchHouseDeathRecords(house: HouseSession): Promise<DeathRecord[]> {
  const token = await ensureFreshHouseToken(house)
  if (!token) {
    throw new Error(`House ${house.label}: session expired`)
  }

  const [events, people] = await Promise.all([
    houseGet<RawEvent[]>(
      house,
      '/api/events/?keys=date,type,attribute_list,backlinks&backlinks=1&pagesize=2000',
      token
    ),
    houseGet<Person[]>(house, '/api/people/?keys=handle,profile,primary_name&pagesize=2000', token),
  ])

  const nameOf = new Map<string, string>()
  for (const person of people) {
    if (person.handle) nameOf.set(person.handle, getPersonName(person))
  }

  const records: DeathRecord[] = []
  for (const event of events) {
    if (!isDeathType(event.type)) continue
    const ymd = extractYMD(event.date)
    if (!ymd || !ymd.y || !ymd.m || !ymd.d) continue
    const personHandle = event.backlinks?.person?.[0]
    if (!personHandle) continue
    const name = nameOf.get(personHandle)
    if (!name) continue
    records.push({
      personHandle,
      name,
      y: ymd.y,
      m: ymd.m,
      d: ymd.d,
      statedLunar: statedLunarOf(event.attribute_list),
      observance: observanceOf(event.attribute_list),
    })
  }

  touchHouse(house.id)
  return records
}
