/**
 * Whose face, and which part of the photo it is.
 *
 * Gramps records no "portrait" flag on a person. The FIRST entry of
 * `media_list` is the portrait by convention — which is why "set as
 * portrait" is a reorder rather than a switch — and that entry's `rect` is
 * the crop, in PERCENT of the image, framing THIS person inside it.
 *
 * The crop is not a nicety. I1123's only photo is a four-man group shot and
 * their portrait is meant to be the second man from the left; drawn
 * uncropped, every one of those four people has the same "portrait".
 *
 * Two shapes to be careful of, both seen in real data:
 *  - `rect` arrives as `[]` when there is no crop, so LENGTH is the test,
 *    not presence.
 *  - a degenerate rect (zero-area or inverted) makes the crop endpoint
 *    answer 500, so it falls back to the whole image instead of rendering
 *    as a broken picture.
 */

/** The sepia silhouette shown for anyone with no photo. */
export const PORTRAIT_PLACEHOLDER = '/vietfam/placeholder-portrait.svg'

export type PortraitRect = [number, number, number, number]

export interface Portrait {
  /** Handle of the Media row — a MediaRef spells it `ref`, never `handle`. */
  handle: string
  /** Absent unless the reference carries a usable crop. */
  rect?: PortraitRect
}

interface MediaRefLike {
  ref?: string
  rect?: unknown
}

export interface PortraitSource {
  media_list?: MediaRefLike[] | null
}

/** The person's portrait reference, or null if they have no photos. */
export function personPortrait(person: PortraitSource | null | undefined): Portrait | null {
  const first = person?.media_list?.[0]
  if (!first?.ref) return null
  const rect = portraitRect(first.rect)
  return rect ? { handle: first.ref, rect } : { handle: first.ref }
}

/**
 * The crop, but only when it is four percentages enclosing real area.
 *
 * Gramps takes the crop as PATH segments —
 * `/api/media/{handle}/cropped/{x1}/{y1}/{x2}/{y2}/thumbnail/{size}` — not
 * as query parameters, and it answers 500 rather than ignoring a rect that
 * encloses nothing.
 */
export function portraitRect(rect: unknown): PortraitRect | undefined {
  if (!Array.isArray(rect) || rect.length !== 4) return undefined

  const bounded: number[] = []
  for (const value of rect) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
    bounded.push(Math.min(100, Math.max(0, Math.round(value))))
  }

  // The zero defaults never survive the emptiness check below; they are here
  // only because the four reads are indexed.
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = bounded
  if (x2 <= x1 || y2 <= y1) return undefined
  return [x1, y1, x2, y2]
}
