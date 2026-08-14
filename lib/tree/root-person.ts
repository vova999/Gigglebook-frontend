/**
 * Who sits at the centre of the tree, and why.
 *
 * Precedence, most explicit first:
 *
 *  1. `?person=` — you followed a link to look at someone specific.
 *  2. the saved home person for this tree — a deliberate per-tree choice.
 *  3. **your claim** — the record you said is you. Having told the app who
 *     you are, you should not have to introduce yourself to the tree again;
 *     a Vietnamese family tree is read outward from oneself (ông nội is
 *     "my" grandfather), so you are the honest default centre.
 *
 * Everything here is a Gramps id (`I0007`), never a handle: the chart
 * components and PersonSelector speak gramps_id. Resolving the claim's
 * handle into an id is the caller's job (see `hooks/use-home-person.ts`).
 */

export type RootSource = 'url' | 'setting' | 'claim'

export interface RootPersonInput {
  /** `?person=` on the tree page. */
  url?: string | null
  /** `homePerson` from this tree's saved settings. */
  stored?: string | null
  /** The gramps_id of the person this account claimed in this tree. */
  claimed?: string | null
}

export interface RootPersonChoice {
  grampsId: string
  source: RootSource
}

function clean(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed || null
}

export function pickRootPerson(input: RootPersonInput): RootPersonChoice | null {
  const url = clean(input.url)
  if (url) return { grampsId: url, source: 'url' }

  const stored = clean(input.stored)
  if (stored) return { grampsId: stored, source: 'setting' }

  const claimed = clean(input.claimed)
  if (claimed) return { grampsId: claimed, source: 'claim' }

  return null
}
