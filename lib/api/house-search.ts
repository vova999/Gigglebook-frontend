/**
 * Cross-house search — the "lookups merge" half of the navigation model
 * (workspaces switch, lookups span all families). One query fans out to
 * every signed-in house with that house's own token; results come back
 * grouped by family, and opening a foreign hit is a doorway that switches
 * into its family first.
 */

import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { touchHouse, type HouseSession } from '@/lib/auth/sessions'

/** One hit from GET /api/search/ — the full object is embedded per hit. */
export interface SearchHit {
  handle: string
  object_type: string
  score?: number
  object: {
    handle?: string
    gramps_id?: string
    title?: string
    desc?: string
    page?: string
    name?: { value?: string } | string
    text?: { string?: string }
    type?: { string?: string } | string
    profile?: {
      name_given?: string
      name_surname?: string
      name?: string
      type?: string
      date?: string
      place_name?: string
      place?: string
      birth?: { date?: string; place_name?: string }
      death?: { date?: string; place_name?: string }
      father?: { name_given?: string; name_surname?: string }
      mother?: { name_given?: string; name_surname?: string }
    }
  }
}

export interface SearchPage {
  hits: SearchHit[]
  totalCount: number
}

/**
 * Search ONE house with its own token (works for non-active houses).
 * Throws when the house can't be reached — the caller reports it by name.
 */
export async function fetchHouseSearch(
  house: HouseSession,
  query: string,
  pageSize: number = 5
): Promise<SearchPage> {
  const token = await ensureFreshHouseToken(house)
  if (!token) {
    throw new Error(`House ${house.label}: session expired`)
  }
  const params = new URLSearchParams({
    query,
    locale: 'en',
    profile: 'all',
    page: '1',
    pagesize: String(pageSize),
  })
  const response = await fetch(`${house.serverUrl}/api/search/?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    throw new Error(`House ${house.label}: HTTP ${response.status} on search`)
  }
  const hits = (await response.json()) as SearchHit[]
  const totalHeader = response.headers.get('X-Total-Count')
  touchHouse(house.id)
  return {
    hits,
    totalCount: totalHeader ? Number(totalHeader) : hits.length,
  }
}
