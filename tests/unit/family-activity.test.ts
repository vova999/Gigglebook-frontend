import { describe, expect, it } from 'vitest'
import { familyActivityLabel, newestPostAt } from '@/lib/home/family-activity'

const NOW = new Date('2026-08-21T12:00:00Z')
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString()

describe('newestPostAt', () => {
  it('finds the newest memory whatever order the server sent', () => {
    expect(
      newestPostAt([{ createdAt: daysAgo(3) }, { createdAt: daysAgo(1) }, { createdAt: daysAgo(9) }])
    ).toBe(daysAgo(1))
  })

  it('is null for a family with nothing written, and skips timestamps it cannot read', () => {
    expect(newestPostAt([])).toBeNull()
    expect(newestPostAt([{ createdAt: 'not a date' }])).toBeNull()
    expect(newestPostAt([{ createdAt: 'not a date' }, { createdAt: daysAgo(2) }])).toBe(daysAgo(2))
  })
})

describe('familyActivityLabel', () => {
  it('leads with what needs you', () => {
    expect(familyActivityLabel({ unread: 2, lastPostAt: daysAgo(3), status: 'ready' }, NOW)).toBe(
      '2 new · last memory 3 days ago'
    )
    expect(familyActivityLabel({ unread: 1, lastPostAt: null, status: 'ready' }, NOW)).toBe('1 new')
  })

  it('otherwise says when the family last spoke', () => {
    expect(familyActivityLabel({ unread: 0, lastPostAt: daysAgo(1), status: 'ready' }, NOW)).toBe(
      'last memory yesterday'
    )
  })

  it('admits silence rather than inventing activity', () => {
    expect(familyActivityLabel({ unread: 0, lastPostAt: null, status: 'ready' }, NOW)).toBe(
      'nothing written yet'
    )
  })

  it('names an unreachable family — quiet must never pass for missing', () => {
    expect(familyActivityLabel({ unread: 3, lastPostAt: daysAgo(1), status: 'error' }, NOW)).toBe(
      "can't be reached"
    )
  })

  it('holds its tongue while the feed is still loading', () => {
    expect(familyActivityLabel({ unread: 0, lastPostAt: null, status: 'loading' }, NOW)).toBe('…')
  })
})
