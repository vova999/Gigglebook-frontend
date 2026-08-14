/**
 * When to ask "who are you in this family?".
 *
 * Claiming your person record is the step that turns a member from an
 * anonymous account into someone the tree knows — but it lives on the family
 * page, and someone who lands on Home may never find it. This is the nudge.
 *
 * It SNOOZES rather than dismisses permanently: Home is the only durable
 * surface for a returning member, so one impatient tap shouldn't cost the
 * feature forever. Snoozes are per tree — joining a second family raises its
 * own prompt independently, which is the per-family model working as
 * designed.
 *
 * The decision is a pure function so it can be tested in the node env; only
 * the storage helpers touch the browser.
 */

const KEY_PREFIX = 'vietfam_claim_snooze:'

/** How long a "later" lasts. */
export const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

export function shouldShowClaimPrompt(input: {
  /** Has this person claimed someone in the active family? */
  claimed: boolean
  /** ms epoch the snooze expires, or null when never snoozed. */
  snoozedUntil: number | null
  now: number
}): boolean {
  if (input.claimed) return false
  if (input.snoozedUntil !== null && input.snoozedUntil > input.now) return false
  return true
}

export function readSnooze(treeId: string | null): number | null {
  if (typeof window === 'undefined' || !treeId) return null
  const raw = window.localStorage.getItem(`${KEY_PREFIX}${treeId}`)
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : null
}

export function snooze(treeId: string | null, now: number = Date.now()): void {
  if (typeof window === 'undefined' || !treeId) return
  window.localStorage.setItem(`${KEY_PREFIX}${treeId}`, String(now + SNOOZE_MS))
}
