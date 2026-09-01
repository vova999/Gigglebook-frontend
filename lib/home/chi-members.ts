/**
 * Who is in a chi, as the members card explains it.
 *
 * The backend resolves membership the same way (app/branches.py); this is
 * the client's reading of the same facts, so a keeper can SEE why someone
 * is in or out: seated by the tree, let in by a keeper, kept out by one, or
 * simply not under this ancestor. Pure — tested in the node env.
 */

import type { MemberInfo } from '@/lib/api/social/membership'
import type { BranchDetail, BranchOverrideMode } from '@/types/social'

export type ChiSeatSource = 'tree' | 'add' | 'remove' | 'none'

export interface ChiMemberRow {
  member: MemberInfo
  /** Their claimed person is one of the chi's seats. */
  inTree: boolean
  override: BranchOverrideMode | null
  isMember: boolean
  source: ChiSeatSource
}

export interface ChiMembers {
  /** Every member of the house, members of the chi first. */
  rows: ChiMemberRow[]
  /** Seats nobody has claimed — people on the tree without an account. */
  treeOnlyHandles: string[]
}

export function resolveChiMembers(
  detail: Pick<BranchDetail, 'people' | 'overrides'>,
  members: ReadonlyArray<MemberInfo>
): ChiMembers {
  const seats = new Set(detail.people)
  const overrides = new Map(detail.overrides.map((o) => [o.username, o.mode]))
  const claimed = new Set<string>()

  const rows = members.map<ChiMemberRow>((member) => {
    const inTree = Boolean(member.personHandle && seats.has(member.personHandle))
    if (member.personHandle) claimed.add(member.personHandle)
    const override = overrides.get(member.username) ?? null
    const isMember = override === 'add' || (inTree && override !== 'remove')
    const source: ChiSeatSource = override ?? (inTree ? 'tree' : 'none')
    return { member, inTree, override, isMember, source }
  })
  rows.sort(
    (a, b) =>
      Number(b.isMember) - Number(a.isMember) ||
      a.member.displayName.localeCompare(b.member.displayName)
  )

  const treeOnlyHandles = detail.people.filter((handle) => !claimed.has(handle))
  return { rows, treeOnlyHandles }
}
