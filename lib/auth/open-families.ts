/**
 * Open ALL the account's families at once.
 *
 * Signing in should end on the merged Home with every family readable — not
 * on a pick-one-to-continue gate. This walks the account's memberships and
 * mints a house session for each one that has no local session yet, so the
 * merged surfaces (home, feed, lịch giỗ) see everything immediately, and
 * switching into any scoped family costs no second sign-in.
 *
 * Mints run sequentially: each one is a Gramps login behind the scenes, and
 * the Gramps token endpoint rate-limits per client. Existing sessions are
 * left alone — their refresh tokens already keep them alive.
 *
 * Callers overlap (sign-in flow, /login account home, main-layout self-heal
 * on new devices), so concurrent calls share one in-flight run.
 */

import {
  isMembershipAvailable,
  membershipSession,
  myMemberships,
  type MembershipInfo,
} from '@/lib/api/social/membership'
import { getIdentity } from '@/lib/auth/identity'
import { listHouses, renameHouse, upsertHouseFromLogin } from '@/lib/auth/sessions'

export interface OpenFamiliesResult {
  memberships: MembershipInfo[]
  /** Sessions minted by THIS run (already-open families don't count). */
  opened: number
  /** Family labels whose session could not be minted. */
  failed: string[]
}

let inFlight: Promise<OpenFamiliesResult> | null = null

export function openAllFamilies(): Promise<OpenFamiliesResult> {
  if (!inFlight) {
    inFlight = doOpen().finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

async function doOpen(): Promise<OpenFamiliesResult> {
  if (!isMembershipAvailable() || !getIdentity()) {
    return { memberships: [], opened: 0, failed: [] }
  }
  const memberships = await myMemberships()
  const have = new Set(listHouses().map((h) => h.treeId))
  const missing = memberships.filter((m) => !have.has(m.treeId))

  let opened = 0
  const failed: string[] = []
  for (const membership of missing) {
    try {
      const grant = await membershipSession(membership.id)
      const house = upsertHouseFromLogin(
        grant.accessToken,
        grant.refreshToken ?? null,
        grant.serverUrl,
        { activate: false }
      )
      renameHouse(house.id, grant.familyLabel)
      opened += 1
    } catch {
      failed.push(membership.familyLabel)
    }
  }
  return { memberships, opened, failed }
}
