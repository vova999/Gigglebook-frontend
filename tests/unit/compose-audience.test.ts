import { describe, expect, it } from 'vitest'
import {
  audienceKey,
  buildAudienceOptions,
  defaultAudience,
  parseAudienceKey,
  taggedOutside,
} from '@/lib/home/compose-audience'
import type { Branch } from '@/types/social'

function chi(overrides: Partial<Branch>): Branch {
  return {
    id: 'c1',
    name: 'Chi ông Ba',
    anchorPersonHandle: 'p1',
    coverUrl: null,
    createdBy: 'linh',
    peopleCount: 27,
    postCount: 0,
    isMember: true,
    isAdmin: false,
    peopleSyncedAt: '2026-09-01T00:00:00Z',
    createdAt: '2026-09-01T00:00:00Z',
    ...overrides,
  }
}

const HOUSES = [
  { id: 'h1', label: 'Nhà Nội' },
  { id: 'h2', label: 'Nhà Ngoại' },
]
const OPTIONS = buildAudienceOptions(HOUSES, {
  h1: [
    chi({ id: 'c2', name: 'Chi ông Cố', peopleCount: 110 }),
    chi({}),
    chi({ id: 'c3', name: 'Chi khác', isMember: false }),
  ],
  h2: undefined,
})

describe('buildAudienceOptions', () => {
  it('offers every family, then only the chi you belong to', () => {
    expect(OPTIONS.map((o) => o.key)).toEqual(['h1', 'h1|c2', 'h1|c1', 'h2'])
  })

  it('carries the label and the seat count the picker prints', () => {
    const ba = OPTIONS.find((o) => o.branchId === 'c1')!
    expect(ba).toMatchObject({ houseLabel: 'Nhà Nội', branchName: 'Chi ông Ba', count: 27 })
    expect(OPTIONS[0]).toMatchObject({ branchId: null, branchName: null, count: null })
  })
})

describe('defaultAudience', () => {
  it("a chi's page writes to that chi — even before the options have loaded", () => {
    expect(defaultAudience([], { targetHouseId: 'h1', targetBranchId: 'c9' })).toEqual({
      houseId: 'h1',
      branchId: 'c9',
    })
  })

  it("a family's page writes to the whole family", () => {
    expect(defaultAudience(OPTIONS, { targetHouseId: 'h1', activeId: 'h2' })).toEqual({
      houseId: 'h1',
      branchId: null,
    })
  })

  it('Home writes where you last wrote, when that is still offered', () => {
    const lastUsed = { houseId: 'h2', branchId: null }
    expect(defaultAudience(OPTIONS, { activeId: 'h1', lastUsed })).toEqual(lastUsed)
  })

  it('the first time on Home, the SMALLEST chi you belong to', () => {
    expect(defaultAudience(OPTIONS, { activeId: 'h2', lastUsed: null })).toEqual({
      houseId: 'h1',
      branchId: 'c1',
    })
  })

  it('a remembered audience that is gone is not trusted', () => {
    const lastUsed = { houseId: 'h1', branchId: 'c3' } // no longer a member
    expect(defaultAudience(OPTIONS, { activeId: 'h2', lastUsed })).toEqual({
      houseId: 'h1',
      branchId: 'c1',
    })
  })

  it('with no chi at all, the active family', () => {
    const plain = buildAudienceOptions(HOUSES, {})
    expect(defaultAudience(plain, { activeId: 'h2' })).toEqual({ houseId: 'h2', branchId: null })
  })

  it('with nothing signed in, nothing', () => {
    expect(defaultAudience([], {})).toBeNull()
  })
})

describe('audienceKey', () => {
  it('round-trips a family and a chi', () => {
    const chiRef = { houseId: 'h1', branchId: 'c1' }
    const houseRef = { houseId: 'h1', branchId: null }
    expect(parseAudienceKey(audienceKey(chiRef))).toEqual(chiRef)
    expect(parseAudienceKey(audienceKey(houseRef))).toEqual(houseRef)
  })
})

describe('taggedOutside', () => {
  const tagged = [
    { handle: 'p2', name: 'Hà' },
    { handle: 'p8', name: 'Lan' },
  ]

  it('names the tagged people the chi does not seat', () => {
    expect(taggedOutside(tagged, ['p1', 'p2', 'p3']).map((p) => p.name)).toEqual(['Lan'])
  })

  it('warns about nobody while the seats are unknown', () => {
    expect(taggedOutside(tagged, undefined)).toEqual([])
  })
})
