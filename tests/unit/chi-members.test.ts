import { describe, expect, it } from 'vitest'
import { resolveChiMembers } from '@/lib/home/chi-members'
import type { MemberInfo } from '@/lib/api/social/membership'

function member(overrides: Partial<MemberInfo> & Pick<MemberInfo, 'username'>): MemberInfo {
  return {
    membershipId: `m-${overrides.username}`,
    displayName: overrides.username,
    role: 1,
    joinedAt: '2026-09-01T00:00:00Z',
    isMe: false,
    ...overrides,
  }
}

const DETAIL = {
  people: ['p1', 'p2', 'p3', 'p4'],
  overrides: [
    { username: 'minh', mode: 'add' as const, createdAt: '2026-09-01T00:00:00Z' },
    { username: 'hoa', mode: 'remove' as const, createdAt: '2026-09-01T00:00:00Z' },
  ],
}

const MEMBERS = [
  member({ username: 'hoa', displayName: 'Hoa', personHandle: 'p3' }),
  member({ username: 'linh', displayName: 'Linh', personHandle: 'p2' }),
  member({ username: 'minh', displayName: 'Minh', personHandle: 'p8' }),
  member({ username: 'tam', displayName: 'Tâm', personHandle: null }),
]

describe('resolveChiMembers', () => {
  const { rows, treeOnlyHandles } = resolveChiMembers(DETAIL, MEMBERS)
  const by = Object.fromEntries(rows.map((r) => [r.member.username, r]))

  it('seats a member whose claimed person the tree places under the anchor', () => {
    expect(by.linh).toMatchObject({ inTree: true, override: null, isMember: true, source: 'tree' })
  })

  it('lets in whoever the keeper added, tree or not', () => {
    expect(by.minh).toMatchObject({ inTree: false, override: 'add', isMember: true, source: 'add' })
  })

  it('keeps out whoever the keeper removed, seat or not', () => {
    expect(by.hoa).toMatchObject({
      inTree: true,
      override: 'remove',
      isMember: false,
      source: 'remove',
    })
  })

  it('an unclaimed member is simply not here', () => {
    expect(by.tam).toMatchObject({ inTree: false, override: null, isMember: false, source: 'none' })
  })

  it('lists members first, then by name', () => {
    expect(rows.map((r) => r.member.username)).toEqual(['linh', 'minh', 'hoa', 'tam'])
  })

  it('names the seats nobody has claimed yet', () => {
    expect(treeOnlyHandles).toEqual(['p1', 'p4'])
  })
})
