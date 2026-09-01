/**
 * Who a memory is for — the composer's audience, as a pure decision.
 *
 * An audience is a family (everyone in the house) or one of its chi. The
 * composer offers every audience you can write to, and picks a default by
 * one rule: a page that stands in a chi writes to that chi; a family's page
 * writes to the whole family; Home writes where you last wrote, and the
 * first time ever to the SMALLEST chi you belong to. Accidentally reaching
 * too few people is a smaller mistake than accidentally reaching the whole
 * clan.
 *
 * Pure so it can be tested in the node env; only the two storage helpers
 * touch the browser.
 */

import type { Branch } from '@/types/social'

export interface AudienceRef {
  houseId: string
  /** null = everyone in the house. */
  branchId: string | null
}

export interface AudienceOption extends AudienceRef {
  key: string
  houseLabel: string
  /** The chi's name; null for the whole house. */
  branchName: string | null
  /** Seats under the anchor as the tree counts them; null for the whole house. */
  count: number | null
}

const SEPARATOR = '|'

export function audienceKey(ref: AudienceRef): string {
  return ref.branchId ? `${ref.houseId}${SEPARATOR}${ref.branchId}` : ref.houseId
}

export function parseAudienceKey(key: string): AudienceRef {
  const at = key.indexOf(SEPARATOR)
  if (at === -1) return { houseId: key, branchId: null }
  return { houseId: key.slice(0, at), branchId: key.slice(at + 1) || null }
}

export function sameAudience(a: AudienceRef | null, b: AudienceRef | null): boolean {
  return Boolean(a && b && a.houseId === b.houseId && a.branchId === b.branchId)
}

/** Every audience on offer: each house, then the chi of it you belong to. */
export function buildAudienceOptions(
  houses: ReadonlyArray<{ id: string; label: string }>,
  branchesByHouse: Readonly<Record<string, ReadonlyArray<Branch> | undefined>>
): AudienceOption[] {
  const options: AudienceOption[] = []
  for (const house of houses) {
    options.push({
      key: audienceKey({ houseId: house.id, branchId: null }),
      houseId: house.id,
      branchId: null,
      houseLabel: house.label,
      branchName: null,
      count: null,
    })
    for (const chi of branchesByHouse[house.id] ?? []) {
      if (!chi.isMember) continue
      options.push({
        key: audienceKey({ houseId: house.id, branchId: chi.id }),
        houseId: house.id,
        branchId: chi.id,
        houseLabel: house.label,
        branchName: chi.name,
        count: chi.peopleCount,
      })
    }
  }
  return options
}

export function defaultAudience(
  options: ReadonlyArray<AudienceOption>,
  input: {
    /** The page stands in this family (its page, or a chi of it). */
    targetHouseId?: string | null
    /** The page stands in this chi — the audience is decided. */
    targetBranchId?: string | null
    activeId?: string | null
    lastUsed?: AudienceRef | null
  }
): AudienceRef | null {
  const offered = (ref: AudienceRef) => options.some((o) => sameAudience(o, ref))

  if (input.targetHouseId && input.targetBranchId) {
    // Locked even before the option list has loaded.
    return { houseId: input.targetHouseId, branchId: input.targetBranchId }
  }
  if (input.targetHouseId) {
    return { houseId: input.targetHouseId, branchId: null }
  }
  if (input.lastUsed && offered(input.lastUsed)) {
    return { houseId: input.lastUsed.houseId, branchId: input.lastUsed.branchId }
  }
  const smallest = options
    .filter((o) => o.branchId !== null)
    .sort(
      (a, b) =>
        (a.count ?? Number.MAX_SAFE_INTEGER) - (b.count ?? Number.MAX_SAFE_INTEGER) ||
        (a.branchName ?? '').localeCompare(b.branchName ?? '')
    )[0]
  if (smallest) return { houseId: smallest.houseId, branchId: smallest.branchId }
  if (input.activeId) return { houseId: input.activeId, branchId: null }
  const first = options[0]
  return first ? { houseId: first.houseId, branchId: first.branchId } : null
}

export const LAST_AUDIENCE_KEY = 'vietfam_compose_audience'

export function readLastAudience(): AudienceRef | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(LAST_AUDIENCE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AudienceRef>
    if (typeof parsed.houseId !== 'string') return null
    return {
      houseId: parsed.houseId,
      branchId: typeof parsed.branchId === 'string' ? parsed.branchId : null,
    }
  } catch {
    return null
  }
}

export function writeLastAudience(ref: AudienceRef): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LAST_AUDIENCE_KEY, JSON.stringify(ref))
  } catch {
    // Storage can be full or blocked; remembering a preference is not worth an error.
  }
}

/**
 * Tagged people who stand outside the audience — they won't see the memory.
 * Tagging never widens the audience; the composer only says so out loud.
 * Unknown seats (still loading) warn about nobody.
 */
export function taggedOutside<T extends { handle: string }>(
  tagged: ReadonlyArray<T>,
  seats: Iterable<string> | null | undefined
): T[] {
  if (!seats) return []
  const seated = new Set(seats)
  return tagged.filter((person) => !seated.has(person.handle))
}
