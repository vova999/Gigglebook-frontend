/**
 * The mark a member wears when there is no photograph of them on file.
 *
 * A featureless gradient circle reads as a placeholder the design forgot to
 * fill in. A letter reads as somebody — which is the truth: a real member of
 * the family, no photo yet. One rule, used by the app bar and by every face
 * in the feed, so a person wears the same letter and the same colour
 * wherever they appear.
 */

/**
 * Their GIVEN name's letter — which in Vietnamese is the LAST token of a
 * name: "Nguyễn Ngọc Tú" → T, "Bà nội Mai" → M (never the honorific).
 *
 * A Western name lands on its surname instead ("Robert F. Garner" → G), and
 * an email on its first letter. Still that person's own letter, which is all
 * this has to be.
 */
export function avatarInitial(name?: string | null): string {
  const tokens = (name ?? '').trim().split(/\s+/).filter(Boolean)
  const last = tokens[tokens.length - 1]
  if (!last) return ''
  // Array.from, not [0]: a name may open with an astral character, and half
  // a surrogate pair renders as a replacement glyph.
  return Array.from(last)[0]!.toLocaleUpperCase('vi')
}

/**
 * Stable colour index per person: one name always draws the same gradient,
 * so a face stays recognisable down a thread even before it has a photo.
 */
export function avatarSeed(name?: string | null): number {
  let hash = 0
  for (const char of name ?? '') {
    hash = (hash * 31 + char.codePointAt(0)!) | 0
  }
  return Math.abs(hash)
}
