import { describe, expect, it } from 'vitest'
import { mergePosts, type HousePost } from '@/lib/api/social/house-feed'

function post(overrides: Partial<HousePost>): HousePost {
  return {
    id: 'p1',
    kind: 'memory',
    author: { id: 'a', displayName: 'A', kinLabel: '' },
    hearts: 0,
    myHeart: false,
    reactions: [],
    replies: [],
    whenLabel: 'now',
    createdAt: '2026-08-01T10:00:00Z',
    houseId: 'h1',
    houseLabel: 'Nhà Nội',
    ...overrides,
  }
}

describe('mergePosts', () => {
  it('merges multiple houses newest-first', () => {
    const noi = [
      post({ id: 'n1', createdAt: '2026-08-03T09:00:00Z' }),
      post({ id: 'n2', createdAt: '2026-08-01T09:00:00Z' }),
    ]
    const ngoai = [
      post({ id: 'g1', houseId: 'h2', houseLabel: 'Nhà Ngoại', createdAt: '2026-08-02T09:00:00Z' }),
    ]
    expect(mergePosts([noi, ngoai]).map((p) => p.id)).toEqual(['n1', 'g1', 'n2'])
  })

  it('keeps house tags on merged posts', () => {
    const merged = mergePosts([
      [post({ id: 'a', houseId: 'h2', houseLabel: 'Nhà Ngoại' })],
      [post({ id: 'b' })],
    ])
    const byId = Object.fromEntries(merged.map((p) => [p.id, p.houseLabel]))
    expect(byId).toEqual({ a: 'Nhà Ngoại', b: 'Nhà Nội' })
  })

  it('breaks timestamp ties stably by house label then id', () => {
    const same = '2026-08-01T10:00:00Z'
    const merged = mergePosts([
      [post({ id: 'z', houseId: 'h2', houseLabel: 'Nhà Ngoại', createdAt: same })],
      [post({ id: 'a', createdAt: same }), post({ id: 'b', createdAt: same })],
    ])
    expect(merged.map((p) => p.id)).toEqual(['z', 'a', 'b'])
  })

  it('handles empty and single-house input', () => {
    expect(mergePosts([])).toEqual([])
    expect(mergePosts([[post({ id: 'only' })]]).map((p) => p.id)).toEqual(['only'])
  })

  it('sorts unparseable timestamps last', () => {
    const merged = mergePosts([
      [post({ id: 'bad', createdAt: 'not-a-date' }), post({ id: 'good' })],
    ])
    expect(merged.map((p) => p.id)).toEqual(['good', 'bad'])
  })
})
