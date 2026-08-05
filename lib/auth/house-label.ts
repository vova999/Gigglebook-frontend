/**
 * House labels people can read. A house created by a plain login starts out
 * labeled with its tree id (a UUID — meaningless to a person). This resolves
 * the tree's real name from its own server (`/api/metadata/` → database.name)
 * with that house's token, once, in the background. Invite-created houses
 * already carry the family label the inviter chose; renames by the user are
 * never overwritten (we only touch labels that still equal the tree id).
 */

import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { listHouses, renameHouse, type HouseSession } from '@/lib/auth/sessions'

/** Still wearing the default (tree id / empty) label? */
export function needsLabel(house: Pick<HouseSession, 'label' | 'treeId'>): boolean {
  if (!house.label) return true
  return house.label === house.treeId
}

// Once per house per page load — repeat calls are free.
const attempted = new Set<string>()

export async function resolveHouseLabels(): Promise<void> {
  for (const house of listHouses()) {
    if (!needsLabel(house) || attempted.has(house.id)) continue
    attempted.add(house.id)
    try {
      const token = await ensureFreshHouseToken(house)
      if (!token) continue
      const response = await fetch(`${house.serverUrl}/api/metadata/`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) continue
      const metadata = (await response.json()) as { database?: { name?: string } }
      const name = metadata?.database?.name?.trim()
      if (name && name !== house.treeId) {
        renameHouse(house.id, name)
      }
    } catch {
      // Offline / unreachable: the id stays until the next page load.
    }
  }
}
