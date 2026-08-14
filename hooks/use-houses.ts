'use client'

/**
 * Your families — reactive view over the per-house session store, plus
 * per-house unread badges (fetched with each house's OWN token; only counts
 * ever cross a house boundary, never content).
 */

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useQueries, useQuery } from '@tanstack/react-query'
import {
  getActiveHouse,
  HOUSE_CHANGED_EVENT,
  listHouses,
  setActiveHouse,
  type HouseSession,
} from '@/lib/auth/sessions'
import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { resolveHouseLabels } from '@/lib/auth/house-label'
import { openAllFamilies } from '@/lib/auth/open-families'

const SOCIAL_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

/**
 * Where to land after a family switch: the SAME feature, in the new family
 * ("stay in place" — looking at Nhà Nội's tree and switching shows Nhà
 * Ngoại's tree). Deep routes whose tail is a per-tree handle can't transfer
 * (handles mean nothing in another tree) and fall back to the section root.
 */
export function switchLanding(pathname: string, newHouseId: string): string {
  if (pathname.startsWith('/family/')) return `/family/${newHouseId}`

  const section = `/${pathname.split('/')[1] ?? ''}`
  // Feature pages with no per-tree identity in the path — keep the full path.
  const KEEP_PATH = new Set(['/home', '/feed', '/search', '/map', '/tree', '/lich-gio'])
  if (KEEP_PATH.has(section)) return pathname
  // Entity sections — their subpaths are handles; land on the list.
  const SECTION_ROOT = new Set([
    '/people',
    '/families',
    '/events',
    '/places',
    '/sources',
    '/citations',
    '/repositories',
    '/notes',
    '/media',
    '/blog',
  ])
  if (SECTION_ROOT.has(section)) return section
  return '/home'
}

/**
 * Self-heal on app entry: mint sessions for any of the account's families
 * this device doesn't hold yet (new device; a family joined elsewhere). The
 * merged surfaces must never silently show a subset. Quiet no-op without an
 * identity, and when every family is already open.
 */
export function useEnsureFamilySessions() {
  useEffect(() => {
    void openAllFamilies()
  }, [])
}

export function useHouses() {
  const router = useRouter()
  const pathname = usePathname() ?? ''
  const [houses, setHouses] = useState<HouseSession[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => {
    const sync = () => {
      setHouses(listHouses())
      setActiveId(getActiveHouse()?.id ?? null)
      // Swap tree-id labels for the tree's real name (idempotent, background)
      // — covers houses added later (login, invite) via the change events.
      void resolveHouseLabels()
    }
    sync()
    window.addEventListener(HOUSE_CHANGED_EVENT, sync)
    window.addEventListener('user:loggedin', sync)
    window.addEventListener('user:loggedout', sync)
    return () => {
      window.removeEventListener(HOUSE_CHANGED_EVENT, sync)
      window.removeEventListener('user:loggedin', sync)
      window.removeEventListener('user:loggedout', sync)
    }
  }, [])

  const switchHouse = (id: string) => {
    if (id === activeId) return
    // Hard context switch: swap the session; the providers swap the query
    // client; stay on the same feature in the newly entered family space
    // (deep per-tree routes fall back to their section root).
    if (setActiveHouse(id)) {
      router.push(switchLanding(pathname, id))
    }
  }

  return { houses, activeId, switchHouse }
}

/**
 * Navigate to a path inside a given house — switching the active house
 * first when the target lives in another family space (the giỗ entries of
 * the merged calendar are doorways).
 */
export function useCrossHouseNav() {
  const router = useRouter()
  return (houseId: string, path: string) => {
    if (getActiveHouse()?.id !== houseId) {
      setActiveHouse(houseId)
    }
    router.push(path)
  }
}

/**
 * Unread notification count for one (possibly non-active) house.
 * Returns 0 quietly on any failure — a badge is a hint, not a promise.
 */
async function fetchHouseUnread(house: HouseSession): Promise<number> {
  if (!SOCIAL_URL) return 0
  const token = await ensureFreshHouseToken(house)
  if (!token) return 0
  const response = await fetch(`${SOCIAL_URL}/v1/me/notifications/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) return 0
  const data = (await response.json()) as { unread?: number }
  return data.unread ?? 0
}

export function useHouseUnread(house: HouseSession, enabled: boolean = true) {
  return useQuery({
    queryKey: ['house-unread', house.id],
    queryFn: () => fetchHouseUnread(house),
    staleTime: 2 * 60 * 1000,
    enabled,
  })
}

/**
 * One bell for everything: unread notifications summed across ALL houses
 * (each fetched with its own token; keys shared with the switcher badges).
 */
export function useMergedUnread(): number {
  const { houses } = useHouses()
  const results = useQueries({
    queries: houses.map((house) => ({
      queryKey: ['house-unread', house.id],
      queryFn: () => fetchHouseUnread(house),
      staleTime: 2 * 60 * 1000,
    })),
  })
  return results.reduce((sum, r) => sum + (r.data ?? 0), 0)
}
