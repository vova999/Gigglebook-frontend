/**
 * What a chi is called before anyone renames it: "Chi ông Ba" — the branch
 * of grandfather Ba. A name, not UI copy, so it is not translated: a family
 * says it this way in any language the app is showing.
 */

import { givenName } from './greeting'

export function defaultChiName(anchor: { name: string; gender?: number | null }): string {
  const given = givenName(anchor.name)
  if (anchor.gender === 1) return `Chi ông ${given}`
  if (anchor.gender === 0) return `Chi bà ${given}`
  return `Chi ${given}`
}
