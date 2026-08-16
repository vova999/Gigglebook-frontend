/**
 * The lunar date AS THE FAMILY STATED IT — stored, not derived.
 *
 * Records keep a solar Gramps Date, and the lunar reading is normally
 * re-derived from it. But a derivation depends on a convention (the
 * calendar's meridian moved in 1968), and a family's statement does not:
 * "bà mất ngày 20 tháng 3 âm lịch" is a fact about the family, not about
 * astronomy. So when a date is ENTERED in lunar mode, the exact digits are
 * also kept on the event as a Gramps attribute (`type: 'Lunar date'`,
 * `value: '20/3/1975'`, month suffixed `n` for a nhuận month) — and where
 * a stated date exists it outranks the derivation: on the giỗ altar and in
 * display, what the family said governs.
 *
 * The solar Date row stays canonical for everything solar; this attribute
 * is provenance, not a second date. When the two stop agreeing (the solar
 * date edited elsewhere without touching the attribute), display says so
 * rather than silently picking one.
 */

import { jdToDate, lunarToSolar, solarToLunar, type LunarDate } from '@/lib/home/amlich'
import { extractYMD } from '@/lib/home/gramps-dates'
import { inLunarRange } from '@/lib/dates/lunar'
import { fuzzyDateFromGramps, type FuzzyFromGramps } from '@/lib/dates/fuzzy-date'

export const LUNAR_ATTRIBUTE_TYPE = 'Lunar date'

/** '20/3/1975', '1/6n/2025' — the wire encoding of a stated lunar date. */
export function encodeLunarDate(lunar: LunarDate): string {
  return `${lunar.day}/${lunar.month}${lunar.leap ? 'n' : ''}/${lunar.year}`
}

const VALUE_RE = /^(\d{1,2})\/(\d{1,2})(n?)\/(\d{4})$/

/**
 * Strict inverse of encodeLunarDate; null on anything else. Purely
 * syntactic plus range checks — whether the nhuận month exists in that
 * year is a conversion concern, answered by lunarMatchesDate.
 */
export function parseLunarDate(value: unknown): LunarDate | null {
  if (typeof value !== 'string') return null
  const match = VALUE_RE.exec(value)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[4])
  if (day < 1 || day > 30 || month < 1 || month > 12 || !inLunarRange(year)) return null
  return { day, month, year, leap: match[3] === 'n' }
}

/** Attribute `type` may arrive as a plain string or a wrapped AttributeType. */
export function attributeType(attr: Record<string, unknown>): string {
  const t = attr.type
  if (typeof t === 'string') return t
  if (t && typeof t === 'object') {
    const wrapped = (t as { string?: unknown }).string
    if (typeof wrapped === 'string') return wrapped
  }
  return ''
}

/** The stated lunar date on an attribute list, or null. */
export function statedLunarOf(attributeList: unknown): LunarDate | null {
  if (!Array.isArray(attributeList)) return null
  for (const entry of attributeList) {
    if (!entry || typeof entry !== 'object') continue
    const attr = entry as Record<string, unknown>
    if (attributeType(attr) !== LUNAR_ATTRIBUTE_TYPE) continue
    return parseLunarDate(attr.value)
  }
  return null
}

/** The Attribute row a stated lunar date is stored as. */
export function lunarDateAttribute(lunar: LunarDate): {
  _class: 'Attribute'
  type: string
  value: string
} {
  return { _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value: encodeLunarDate(lunar) }
}

/**
 * The attribute list with the stated lunar date set/replaced (lunar given)
 * or removed (null). Every other attribute passes through untouched.
 */
export function upsertLunarAttribute(list: unknown, lunar: LunarDate | null): unknown[] {
  const others = Array.isArray(list)
    ? list.filter((entry) => {
        if (!entry || typeof entry !== 'object') return true
        return attributeType(entry as Record<string, unknown>) !== LUNAR_ATTRIBUTE_TYPE
      })
    : []
  return lunar ? [...others, lunarDateAttribute(lunar)] : others
}

/**
 * The GREGORIAN day a recorded date names, or null when it doesn't name
 * exactly one (partial, range, absent). A Date row's dateval digits are in
 * the row's own calendar — a Julian-calendar or dual-dated record must not
 * feed its raw digits to the lunar engine, so those resolve through
 * `sortval`, which Gramps keeps as a calendar-independent Julian day number.
 */
function gregorianDayOf(dateLike: unknown): { y: number; m: number; d: number } | null {
  if (!dateLike) return null
  if (typeof dateLike !== 'object' || Array.isArray(dateLike)) {
    const ymd = extractYMD(dateLike)
    return ymd && ymd.y && ymd.m && ymd.d ? ymd : null
  }
  const obj = dateLike as { calendar?: unknown; dateval?: unknown; sortval?: unknown }
  const dateval = Array.isArray(obj.dateval) ? obj.dateval : null
  if (!dateval || dateval.length !== 4) return null
  const [d, m, y, slash] = dateval
  if (typeof d !== 'number' || typeof m !== 'number' || typeof y !== 'number') return null
  if (!d || !m || !y) return null
  const calendar = typeof obj.calendar === 'number' ? obj.calendar : 0
  if (calendar === 0 && slash !== true) return { y, m, d }
  if (typeof obj.sortval === 'number' && obj.sortval > 0) {
    const [gd, gm, gy] = jdToDate(obj.sortval)
    return { y: gy, m: gm, d: gd }
  }
  return null
}

/**
 * Does the stated lunar date convert (under the current convention) to
 * exactly the solar day this date-like holds? False on partial or absent
 * solar dates — agreement can only be checked against a full day.
 */
export function lunarMatchesDate(lunar: LunarDate, dateLike: unknown): boolean {
  const ymd = gregorianDayOf(dateLike)
  if (!ymd) return false
  const solar = lunarToSolar(lunar.day, lunar.month, lunar.year, lunar.leap)
  return !!solar && solar[0] === ymd.d && solar[1] === ymd.m && solar[2] === ymd.y
}

export interface LunarReading {
  lunar: LunarDate
  /** True when this comes from the stored attribute, not derivation. */
  stated: boolean
  /** Stated but no longer matching the solar record (edited elsewhere). */
  mismatch: boolean
}

/**
 * The lunar reading of an event, for display: the stated date when one is
 * stored, the derived reading otherwise, null when neither is possible.
 */
export function lunarReadingOf(event: {
  date?: unknown
  attribute_list?: unknown
}): LunarReading | null {
  const stated = statedLunarOf(event.attribute_list)
  if (stated) {
    return { lunar: stated, stated: true, mismatch: !lunarMatchesDate(stated, event.date) }
  }
  const ymd = gregorianDayOf(event.date)
  if (!ymd || !inLunarRange(ymd.y)) return null
  return { lunar: solarToLunar(ymd.d, ymd.m, ymd.y), stated: false, mismatch: false }
}

export interface EventDateSeed {
  from: FuzzyFromGramps
  /** The stated-but-mismatched lunar date, when seeding fell back to solar. */
  conflict: LunarDate | null
}

/**
 * How an event's date seeds the fuzzy field. A stated lunar date that still
 * round-trips to the stored solar day seeds the field in LUNAR mode with
 * the family's own digits — so an untouched save writes back exactly what
 * was read. A stated date that no longer matches seeds solar (the record's
 * truth) and reports the conflict so the form can say why. Complex and
 * empty dates pass through untouched — the field cannot edit them either way.
 */
export function eventDateSeed(event: {
  date?: unknown
  attribute_list?: unknown
}): EventDateSeed {
  const from = fuzzyDateFromGramps(event.date)
  const stated = statedLunarOf(event.attribute_list)
  if (!stated || from.kind !== 'simple') return { from, conflict: null }
  if (!lunarMatchesDate(stated, event.date)) return { from, conflict: stated }
  return {
    from: {
      kind: 'simple',
      value: {
        ...from.value,
        calendar: 'lunar',
        day: String(stated.day),
        month: String(stated.month),
        year: String(stated.year),
        leap: stated.leap,
      },
    },
    conflict: null,
  }
}
