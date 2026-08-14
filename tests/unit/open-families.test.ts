// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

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

// ── mocks: network + identity ───────────────────────────────────────────────
const myMemberships = vi.fn()
const membershipSession = vi.fn()
vi.mock('@/lib/api/social/membership', () => ({
  isMembershipAvailable: () => true,
  myMemberships: (...args: unknown[]) => myMemberships(...args),
  membershipSession: (...args: unknown[]) => membershipSession(...args),
}))

const getIdentity = vi.fn()
vi.mock('@/lib/auth/identity', () => ({
  getIdentity: (...args: unknown[]) => getIdentity(...args),
}))

// Import AFTER the shims + mocks exist.
const { openAllFamilies } = await import('../../lib/auth/open-families')
const sessions = await import('../../lib/auth/sessions')

/** Unsigned JWT with the given claims — jwtDecode only base64-decodes. */
function makeJwt(claims: Record<string, unknown>): string {
  const enc = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + 3600
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ exp, ...claims })}.sig`
}

function grantFor(treeId: string, label: string) {
  return {
    serverUrl: 'http://api',
    treeId,
    familyLabel: label,
    accessToken: makeJwt({ tree: treeId }),
    refreshToken: null,
  }
}

const NOI = { id: 'm-noi', treeId: 'tree-noi', familyLabel: 'Nhà Nội', role: 4, joinedAt: '' }
const NGOAI = { id: 'm-ngoai', treeId: 'tree-ngoai', familyLabel: 'Nhà Ngoại', role: 1, joinedAt: '' }

beforeEach(() => {
  storage.clear()
  vi.clearAllMocks()
  getIdentity.mockReturnValue({ token: 't', account: { id: 'a' } })
})

describe('openAllFamilies', () => {
  it('mints a session for every family and keeps the first one active', async () => {
    myMemberships.mockResolvedValue([NOI, NGOAI])
    membershipSession.mockImplementation(async (id: string) =>
      id === 'm-noi' ? grantFor('tree-noi', 'Nhà Nội') : grantFor('tree-ngoai', 'Nhà Ngoại')
    )

    const result = await openAllFamilies()

    expect(result.opened).toBe(2)
    expect(result.failed).toEqual([])
    const houses = sessions.listHouses()
    expect(houses.map((h) => h.label).sort()).toEqual(['Nhà Ngoại', 'Nhà Nội'])
    // Background mints don't fight over focus — the first house stays active.
    expect(sessions.getActiveHouse()?.treeId).toBe('tree-noi')
  })

  it('leaves already-open families alone and does not steal the active house', async () => {
    const existing = sessions.upsertHouseFromLogin(makeJwt({ tree: 'tree-noi' }), null, 'http://api')
    sessions.renameHouse(existing.id, 'Nhà Nội')

    myMemberships.mockResolvedValue([NOI, NGOAI])
    membershipSession.mockResolvedValue(grantFor('tree-ngoai', 'Nhà Ngoại'))

    const result = await openAllFamilies()

    expect(result.opened).toBe(1)
    expect(membershipSession).toHaveBeenCalledTimes(1)
    expect(membershipSession).toHaveBeenCalledWith('m-ngoai')
    expect(sessions.getActiveHouse()?.id).toBe(existing.id)
    expect(sessions.listHouses()).toHaveLength(2)
  })

  it('a family that fails to open does not block the others', async () => {
    myMemberships.mockResolvedValue([NOI, NGOAI])
    membershipSession.mockImplementation(async (id: string) => {
      if (id === 'm-noi') throw new Error('backend hiccup')
      return grantFor('tree-ngoai', 'Nhà Ngoại')
    })

    const result = await openAllFamilies()

    expect(result.opened).toBe(1)
    expect(result.failed).toEqual(['Nhà Nội'])
    expect(sessions.listHouses().map((h) => h.treeId)).toEqual(['tree-ngoai'])
  })

  it('overlapping calls share one run', async () => {
    myMemberships.mockResolvedValue([NOI])
    membershipSession.mockResolvedValue(grantFor('tree-noi', 'Nhà Nội'))

    const [a, b] = await Promise.all([openAllFamilies(), openAllFamilies()])

    expect(a).toBe(b)
    expect(myMemberships).toHaveBeenCalledTimes(1)
    expect(membershipSession).toHaveBeenCalledTimes(1)
  })

  it('is a quiet no-op without an identity', async () => {
    getIdentity.mockReturnValue(null)

    const result = await openAllFamilies()

    expect(result).toEqual({ memberships: [], opened: 0, failed: [] })
    expect(myMemberships).not.toHaveBeenCalled()
  })
})
