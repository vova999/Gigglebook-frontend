// @vitest-environment node
//
// What counts as a session — the predicate behind the (main)/layout.tsx guard.
//
// The bug it replaces: `isAuthenticated` was `!!getAccessToken()`, true of any
// non-empty string. A token that expired days ago, or one minted for a user
// since deleted, kept the whole app rendered while every query 401'd behind it.
import { beforeEach, describe, expect, it } from 'vitest'
// Type-only: erased at compile time, so it never loads the module before the
// shims below exist.
import type { HouseSession } from '../../lib/auth/sessions'

// ── shims: tokens.ts → sessions.ts touch window + localStorage ──────────────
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
const { isSessionLive } = await import('../../lib/auth/tokens')

/** Unsigned JWT expiring `secondsFromNow` from now — jwtDecode only decodes. */
function makeJwt(secondsFromNow: number): string {
  const enc = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString('base64url')
  const exp = Math.floor(Date.now() / 1000) + secondsFromNow
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ exp, tree: '691cb6ff' })}.sig`
}

function house(over: Partial<HouseSession> = {}): HouseSession {
  return {
    id: 'h1',
    label: 'Nhà mình',
    serverUrl: 'http://localhost:5555',
    treeId: '691cb6ff',
    accessToken: makeJwt(3600),
    refreshToken: 'refresh-token',
    lastSyncedAt: null,
    ...over,
  }
}

beforeEach(() => {
  storage.clear()
})

describe('isSessionLive', () => {
  it('no house at all is not a session', () => {
    expect(isSessionLive(null)).toBe(false)
  })

  it('a fresh access token is a session', () => {
    expect(isSessionLive(house())).toBe(true)
  })

  it('an expired access token still backed by a refresh token is a session', () => {
    // The everyday case: a tab left open past the 15-minute access-token life.
    // Signing this person out would be the regression, not the fix.
    expect(isSessionLive(house({ accessToken: makeJwt(-60) }))).toBe(true)
  })

  it('an expired access token with nothing to renew it is NOT a session', () => {
    // The dead end this predicate exists for: refresh.ts returns null without
    // signing out when there is no refresh token, so nothing else notices.
    expect(isSessionLive(house({ accessToken: makeJwt(-60), refreshToken: null }))).toBe(false)
  })

  it('treats a token inside its last minute as already gone', () => {
    // isTokenExpired retires a token 60s early so it is never used mid-flight.
    expect(isSessionLive(house({ accessToken: makeJwt(30), refreshToken: null }))).toBe(false)
  })

  it('a fresh token needs no refresh token', () => {
    expect(isSessionLive(house({ refreshToken: null }))).toBe(true)
  })

  it('garbage in storage is not a session', () => {
    expect(isSessionLive(house({ accessToken: 'not-a-jwt', refreshToken: null }))).toBe(false)
  })
})
