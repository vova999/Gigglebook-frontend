// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'

// ── shims: sessions.ts touches window + localStorage ────────────────────────
class MemoryStorage {
  private map = new Map<string, string>()
  getItem(key: string) {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.map.set(key, value)
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
  clear() {
    this.map.clear()
  }
}

const storage = new MemoryStorage()
;(globalThis as Record<string, unknown>).localStorage = storage
;(globalThis as Record<string, unknown>).window = {
  dispatchEvent: () => true,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  localStorage: storage,
}

// Import AFTER the shims exist.
const sessions = await import('../../lib/auth/sessions')
const tokens = await import('../../lib/auth/tokens')
const { STORAGE_KEYS } = await import('../../lib/constants')

/** Unsigned JWT with the given claims — jwtDecode only base64-decodes. */
function makeJwt(claims: Record<string, unknown>): string {
  const enc = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + 3600
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ exp, ...claims })}.sig`
}

beforeEach(() => {
  storage.clear()
})

describe('per-house session store', () => {
  it('creates the first house from a login and makes it active', () => {
    const house = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'refresh-1')
    expect(sessions.getActiveHouse()?.id).toBe(house.id)
    expect(house.treeId).toBe('noi')
    expect(tokens.getAccessToken()).toBe(house.accessToken)
    expect(tokens.getRefreshToken()).toBe('refresh-1')
  })

  it('re-login to the same (server, tree) updates the house, no duplicate', () => {
    const first = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    const second = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r2')
    expect(second.id).toBe(first.id)
    expect(sessions.listHouses()).toHaveLength(1)
    expect(tokens.getRefreshToken()).toBe('r2')
  })

  it('login to a different tree ADDS a house and activates it', () => {
    sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    const ngoai = sessions.upsertHouseFromLogin(makeJwt({ tree: 'ngoai' }), 'r2')
    expect(sessions.listHouses()).toHaveLength(2)
    expect(sessions.getActiveHouse()?.id).toBe(ngoai.id)
  })

  it('switching houses is a hard swap of the active tokens', () => {
    const noi = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    sessions.upsertHouseFromLogin(makeJwt({ tree: 'ngoai' }), 'r2')

    sessions.setActiveHouse(noi.id)
    expect(tokens.getTreeId()).toBe('noi')
    expect(tokens.getRefreshToken()).toBe('r1')
  })

  it('logout leaves the other houses standing and activates the next', () => {
    sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    sessions.upsertHouseFromLogin(makeJwt({ tree: 'ngoai' }), 'r2')

    expect(tokens.logout()).toBe(true) // ngoai signed out → noi takes over
    expect(sessions.listHouses()).toHaveLength(1)
    expect(tokens.getTreeId()).toBe('noi')

    expect(tokens.logout()).toBe(false) // last house gone
    expect(tokens.getAccessToken()).toBeNull()
  })

  it('migrates a legacy single-slot session into the first house', () => {
    const legacy = makeJwt({ tree: 'legacy-tree' })
    storage.setItem(STORAGE_KEYS.ACCESS_TOKEN, legacy)
    storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'legacy-refresh')

    const active = sessions.getActiveHouse()
    expect(active?.treeId).toBe('legacy-tree')
    expect(active?.accessToken).toBe(legacy)
    expect(active?.refreshToken).toBe('legacy-refresh')
    // Legacy keys are consumed.
    expect(storage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
    expect(storage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
  })

  it('updateHouseTokens touches only the given house', () => {
    const noi = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    const ngoai = sessions.upsertHouseFromLogin(makeJwt({ tree: 'ngoai' }), 'r2')

    const fresh = makeJwt({ tree: 'noi', v: 2 })
    sessions.updateHouseTokens(noi.id, fresh, 'r1b')

    expect(sessions.getHouse(noi.id)?.accessToken).toBe(fresh)
    expect(sessions.getHouse(noi.id)?.refreshToken).toBe('r1b')
    expect(sessions.getHouse(ngoai.id)?.refreshToken).toBe('r2')
    // ngoai is still the active house — background refresh must not switch.
    expect(sessions.getActiveHouse()?.id).toBe(ngoai.id)
  })

  it('renames a house', () => {
    const house = sessions.upsertHouseFromLogin(makeJwt({ tree: 'noi' }), 'r1')
    sessions.renameHouse(house.id, 'Nhà nội — Trần')
    expect(sessions.getHouse(house.id)?.label).toBe('Nhà nội — Trần')
  })
})
