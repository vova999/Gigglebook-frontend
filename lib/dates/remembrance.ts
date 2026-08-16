/**
 * Which calendar a person's death anniversary follows.
 *
 * The giỗ is lunar by default and by tradition, but a mixed family holds
 * people remembered both ways: bà nội on 20/3 âm lịch, a Western
 * father-in-law on the same solar date every year. The choice belongs to
 * the DECEASED, not the viewer — the altar is a coordination surface, so
 * every relative on every device must see the same date — which is why it
 * lives on the death event itself as a Gramps attribute
 * (`type: 'Remembrance calendar'`, `value: 'solar'`) and never in any
 * per-device setting.
 *
 * Absence means lunar: only a solar choice is written, and flipping back
 * to lunar removes the attribute, so a tree that never touches this stays
 * byte-identical to one recorded before the feature existed.
 */

import { attributeType } from '@/lib/dates/lunar-attribute'

export const REMEMBRANCE_ATTRIBUTE_TYPE = 'Remembrance calendar'

export type Observance = 'lunar' | 'solar'

/**
 * The observance an attribute list declares. 'solar' only on an exact
 * match — a garbled value must not silently move someone's giỗ off the
 * lunar calendar.
 */
export function observanceOf(attributeList: unknown): Observance {
  if (!Array.isArray(attributeList)) return 'lunar'
  for (const entry of attributeList) {
    if (!entry || typeof entry !== 'object') continue
    const attr = entry as Record<string, unknown>
    if (attributeType(attr) !== REMEMBRANCE_ATTRIBUTE_TYPE) continue
    return attr.value === 'solar' ? 'solar' : 'lunar'
  }
  return 'lunar'
}

/** The Attribute row a solar observance is stored as. */
export function observanceAttribute(): {
  _class: 'Attribute'
  type: string
  value: string
} {
  return { _class: 'Attribute', type: REMEMBRANCE_ATTRIBUTE_TYPE, value: 'solar' }
}

/**
 * The attribute list with the observance set to `observance`: 'solar'
 * sets/replaces the attribute, 'lunar' removes it (lunar is the default,
 * not a stored value). Every other attribute passes through untouched.
 */
export function upsertObservanceAttribute(list: unknown, observance: Observance): unknown[] {
  const others = Array.isArray(list)
    ? list.filter((entry) => {
        if (!entry || typeof entry !== 'object') return true
        return attributeType(entry as Record<string, unknown>) !== REMEMBRANCE_ATTRIBUTE_TYPE
      })
    : []
  return observance === 'solar' ? [...others, observanceAttribute()] : others
}
