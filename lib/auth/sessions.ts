/**
 * Per-house session store — the heart of multi-tree ("Your families").
 *
 * One person can belong to several family spaces (nhà nội, nhà ngoại, the
 * spouse's sides). Each is a `HouseSession`: which server, which tree, and
 * the token pair for it. The ACTIVE house is what the whole app renders;
 * switching is a hard context switch. Non-active houses keep their tokens so
 * the merged remembrance calendar and unread badges can reach them without
 * re-authenticating (see docs/MULTI_TREE_DESIGN.md).
 *
 * Identity: a house is (serverUrl, treeId). Logging in again to the same
 * pair updates that house's tokens instead of duplicating it — so the store
 * needs no special "add a family" mode.
 */

import { jwtDecode } from 'jwt-decode'
import { API_URL, STORAGE_KEYS } from '@/lib/constants'
import type { TokenClaims } from '@/types/api'

export interface HouseSession {
  id: string
  /** Display name in the switcher; defaults to the tree id until renamed. */
  label: string
  /** Gramps Web API base URL for this house (per-house — houses may live on different servers). */
  serverUrl: string
  treeId: string | null
  accessToken: string
  refreshToken: string | null
  /** Last time we successfully talked to this house (ms epoch). */
  lastSyncedAt: number | null
}

interface SessionStore {
  active: string | null
  houses: HouseSession[]
}

/** Fired on any change to the store (switch, add, remove, token update). */
export const HOUSE_CHANGED_EVENT = 'house:changed'

const EMPTY: SessionStore = { active: null, houses: [] }

function hasWindow(): boolean {
  return typeof window !== 'undefined'
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function claimsOf(accessToken: string): TokenClaims | null {
  try {
    return jwtDecode<TokenClaims>(accessToken)
  } catch {
    return null
  }
}

function readRaw(): SessionStore {
  if (!hasWindow()) return EMPTY
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SESSIONS)
    if (!stored) return EMPTY
    const parsed = JSON.parse(stored) as SessionStore
    if (!Array.isArray(parsed.houses)) return EMPTY
    return parsed
  } catch {
    return EMPTY
  }
}

function write(store: SessionStore): void {
  if (!hasWindow()) return
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(store))
  window.dispatchEvent(new CustomEvent(HOUSE_CHANGED_EVENT))
}

/**
 * Read the store, absorbing a legacy single-slot session (pre-multi-tree
 * localStorage keys) into the first house on first sight.
 */
export function readStore(): SessionStore {
  const store = readRaw()
  if (store.houses.length > 0) return store

  if (!hasWindow()) return store
  const legacyAccess = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
  if (!legacyAccess) return store

  const claims = claimsOf(legacyAccess)
  const house: HouseSession = {
    id: newId(),
    label: claims?.tree || 'My family',
    serverUrl: API_URL,
    treeId: claims?.tree || null,
    accessToken: legacyAccess,
    refreshToken: localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
    lastSyncedAt: null,
  }
  const migrated: SessionStore = { active: house.id, houses: [house] }
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN_EXPIRES)
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
  write(migrated)
  return migrated
}

export function listHouses(): HouseSession[] {
  return readStore().houses
}

export function getActiveHouse(): HouseSession | null {
  const store = readStore()
  return store.houses.find((h) => h.id === store.active) ?? store.houses[0] ?? null
}

export function getHouse(id: string): HouseSession | null {
  return readStore().houses.find((h) => h.id === id) ?? null
}

/** Hard context switch. Returns the newly active house. */
export function setActiveHouse(id: string): HouseSession | null {
  const store = readStore()
  const house = store.houses.find((h) => h.id === id)
  if (!house) return null
  write({ ...store, active: id })
  return house
}

/**
 * Upsert from a successful login: identity is (serverUrl, treeId). The house
 * becomes active — unless `activate: false` (background minting of the OTHER
 * families after sign-in must not steal focus from the one being viewed; a
 * first house always activates, something must be active).
 */
export function upsertHouseFromLogin(
  accessToken: string,
  refreshToken: string | null,
  serverUrl: string = API_URL,
  opts: { activate?: boolean } = {}
): HouseSession {
  const activate = opts.activate ?? true
  const store = readStore()
  const treeId = claimsOf(accessToken)?.tree || null
  const existing = store.houses.find((h) => h.serverUrl === serverUrl && h.treeId === treeId)

  if (existing) {
    const updated: HouseSession = {
      ...existing,
      accessToken,
      refreshToken: refreshToken ?? existing.refreshToken,
      lastSyncedAt: Date.now(),
    }
    write({
      active: activate ? existing.id : (store.active ?? existing.id),
      houses: store.houses.map((h) => (h.id === existing.id ? updated : h)),
    })
    return updated
  }

  const house: HouseSession = {
    id: newId(),
    label: treeId || 'My family',
    serverUrl,
    treeId,
    accessToken,
    refreshToken,
    lastSyncedAt: Date.now(),
  }
  write({
    active: activate || !store.active ? house.id : store.active,
    houses: [...store.houses, house],
  })
  return house
}

/** Update tokens for one house (refresh flow — active or background house). */
export function updateHouseTokens(
  id: string,
  accessToken: string,
  refreshToken?: string | null
): void {
  const store = readStore()
  write({
    ...store,
    houses: store.houses.map((h) =>
      h.id === id
        ? {
            ...h,
            accessToken,
            refreshToken: refreshToken ?? h.refreshToken,
            lastSyncedAt: Date.now(),
          }
        : h
    ),
  })
}

/** Note a successful (or failed=null) sync without touching tokens. */
export function touchHouse(id: string, syncedAt: number = Date.now()): void {
  const store = readStore()
  write({
    ...store,
    houses: store.houses.map((h) => (h.id === id ? { ...h, lastSyncedAt: syncedAt } : h)),
  })
}

export function renameHouse(id: string, label: string): void {
  const store = readStore()
  write({
    ...store,
    houses: store.houses.map((h) => (h.id === id ? { ...h, label } : h)),
  })
}

/**
 * Sign out of one house. If it was active, the next remaining house becomes
 * active. Returns the new active house (null = no sessions left).
 */
export function removeHouse(id: string): HouseSession | null {
  const store = readStore()
  const houses = store.houses.filter((h) => h.id !== id)
  const active = store.active === id ? (houses[0]?.id ?? null) : store.active
  write({ active, houses })
  return houses.find((h) => h.id === active) ?? null
}

/** Sign out everywhere. */
export function clearAllHouses(): void {
  write({ active: null, houses: [] })
}
