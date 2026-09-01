/**
 * Chi — the branch audiences inside a house. Every call speaks for ONE
 * house with that house's own token (the same door createHousePost and
 * setHouseCover use), so a chi can be read, founded or corrected from any
 * family page without touching the active context. The backend decides who
 * may do what (docs/BRANCH_DESIGN.md); this file only carries the words.
 *
 * Without a configured social backend there are no chi: the list is empty
 * and the composer collapses back to choosing a family.
 */

import type { HouseSession } from '@/lib/auth/sessions'
import type { Branch, BranchDetail, BranchOverrideMode } from '@/types/social'
import { houseSocialFetch } from './house-feed'

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

export function isChiAvailable(): boolean {
  return BASE_URL !== ''
}

export interface BranchCreateInput {
  anchorPersonHandle: string
  name: string
  /** The seats: everyone the tree places under the anchor (the anchor is seated regardless). */
  personHandles: string[]
}

export interface BranchPatch {
  name?: string
  /** Omit to leave the cover alone; null takes it down. */
  coverUrl?: string | null
}

/** Every chi in the house — by name for all, with `isMember` saying which are yours. */
export async function listHouseBranches(house: HouseSession): Promise<Branch[]> {
  if (!BASE_URL) return []
  return houseSocialFetch<Branch[]>(house, '/v1/branches')
}

/** The inside of one chi: seats and the keeper's corrections. Members and keepers only. */
export async function getHouseBranch(house: HouseSession, branchId: string): Promise<BranchDetail> {
  return houseSocialFetch<BranchDetail>(house, `/v1/branches/${branchId}`)
}

export async function createBranch(house: HouseSession, input: BranchCreateInput): Promise<Branch> {
  return houseSocialFetch<Branch>(house, '/v1/branches', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateBranch(
  house: HouseSession,
  branchId: string,
  patch: BranchPatch
): Promise<BranchDetail> {
  return houseSocialFetch<BranchDetail>(house, `/v1/branches/${branchId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

/** Re-seat the chi from a fresh reading of the tree; overrides survive. */
export async function setBranchPeople(
  house: HouseSession,
  branchId: string,
  personHandles: string[]
): Promise<BranchDetail> {
  return houseSocialFetch<BranchDetail>(house, `/v1/branches/${branchId}/people`, {
    method: 'PUT',
    body: JSON.stringify({ personHandles }),
  })
}

export async function setBranchOverride(
  house: HouseSession,
  branchId: string,
  username: string,
  mode: BranchOverrideMode
): Promise<BranchDetail> {
  return houseSocialFetch<BranchDetail>(
    house,
    `/v1/branches/${branchId}/members/${encodeURIComponent(username)}`,
    { method: 'PUT', body: JSON.stringify({ mode }) }
  )
}

/** Back to what the tree says about this person. */
export async function clearBranchOverride(
  house: HouseSession,
  branchId: string,
  username: string
): Promise<BranchDetail> {
  return houseSocialFetch<BranchDetail>(
    house,
    `/v1/branches/${branchId}/members/${encodeURIComponent(username)}`,
    { method: 'DELETE' }
  )
}

/** Only an empty chi can go — the backend refuses one with memories in it. */
export async function deleteBranch(house: HouseSession, branchId: string): Promise<void> {
  await houseSocialFetch<void>(house, `/v1/branches/${branchId}`, { method: 'DELETE' })
}
