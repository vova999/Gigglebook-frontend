/**
 * What to call the signed-in person.
 *
 * Four systems have an opinion and they disagree, so the order matters:
 *
 *   1. the VietFam account name — what they typed in Settings, updated
 *      instantly on save (no cache to go stale);
 *   2. the active family's profile name — correct, but served from a query
 *      with a 5-minute staleTime, so it lags a rename;
 *   3. the Gramps user's full_name — written once when the account was
 *      provisioned and never updated, so stale by construction;
 *   4. the Gramps username — which, for real users, is a UUID.
 *
 * Account-first also matches scope: the greeting appears on Home and the
 * feed, which span EVERY family (lib/family-scope.ts), so answering with one
 * family's name would be a category error. Per-family names are untouched —
 * they render from `post.author.displayName`, not from here.
 *
 * Pure on purpose: the vitest setup runs in a node environment, so the
 * decision lives here and the hook stays a thin wiring layer.
 */

/** uuid4, bare 32-hex, or the token subject — machine ids, never names. */
export function looksLikeId(value: string, sub?: string | null): boolean {
  const trimmed = value.trim()
  if (sub && trimmed === sub.trim()) return true
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true
  return false
}

export interface NameSources {
  /** VietFam account display name (localStorage — instant after a rename). */
  accountName?: string | null
  /** The active family's social profile name. */
  profileName?: string | null
  /** Gramps user full_name. */
  grampsFullName?: string | null
  /** Gramps username — usually a UUID; only used if it isn't id-shaped. */
  grampsUsername?: string | null
  /** JWT subject, so a name equal to it can be rejected. */
  sub?: string | null
}

/**
 * The best human name available, or null when every source is a machine id.
 * Callers decide their own fallback — a greeting drops the name entirely
 * rather than saying "Chào buổi sáng, You."
 */
export function resolveMyName(sources: NameSources): string | null {
  const candidates = [
    sources.accountName,
    sources.profileName,
    sources.grampsFullName,
    sources.grampsUsername,
  ]
  for (const candidate of candidates) {
    if (!candidate) continue
    const trimmed = candidate.trim()
    if (!trimmed) continue
    if (trimmed === 'You') continue // the old placeholder, never a real name
    if (looksLikeId(trimmed, sources.sub)) continue
    return trimmed
  }
  return null
}
