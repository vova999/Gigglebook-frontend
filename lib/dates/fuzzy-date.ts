/**
 * Gramps fuzzy dates as plain data.
 *
 * A calendar widget assumes you know the day and can click to it; family
 * memory rarely works that way. What people actually know is "1952",
 * "March 1952", "before 1975", "around 1940" — so the fuzzy field takes a
 * year first, lets the month and day stay empty, and offers the fuzziness
 * (about / before / after) that Gramps records natively.
 *
 * This module is the pure half: the form value, both directions of the wire
 * conversion, and the sentence preview. No React — the add-person page, the
 * add-relative dialog, the edit page and node-side unit tests all share it.
 *
 * Wire format notes (both were wrong in the older calendar picker):
 *  - `dateval` is [day, month, year, slash] — day FIRST, zeros for parts
 *    not given. Ranges and spans carry EIGHT entries (two quadruples).
 *  - `sortval` is a Julian day number.
 */

import type { GrampsDateValue, LifeEventInput, PlaceValue } from '@/lib/api/person-create'

/** Gramps date modifiers the fuzzy field offers (range/span stay expert territory). */
export const FUZZY_MODIFIERS = [
  { value: 0, label: 'On' },
  { value: 3, label: 'About' },
  { value: 1, label: 'Before' },
  { value: 2, label: 'After' },
] as const

const MODIFIER_WORD: Record<number, string> = { 0: '', 3: 'about ', 1: 'before ', 2: 'after ' }

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** What the form holds while the user types — strings, so fields can be empty. */
export interface FuzzyDateValue {
  year: string
  month: string // '1'..'12' or ''
  day: string
  modifier: number
}

export const emptyFuzzyDate: FuzzyDateValue = { year: '', month: '', day: '', modifier: 0 }

export const parseDatePart = (raw: string, max: number): number => {
  const n = parseInt(raw, 10)
  return Number.isFinite(n) && n >= 1 && n <= max ? n : 0
}

/** Gregorian date to Julian day, as Gramps expects in `sortval`. */
const julianDay = (year: number, month: number, day: number): number =>
  Math.ceil(2440587.5 + Date.UTC(year, (month || 1) - 1, day || 1) / 86400000)

/** A date only counts once it has a year. */
export function fuzzyDateToGramps(value: FuzzyDateValue): GrampsDateValue | undefined {
  const year = parseInt(value.year, 10)
  if (!Number.isFinite(year) || year <= 0) return undefined
  const month = parseDatePart(value.month, 12)
  const day = month ? parseDatePart(value.day, 31) : 0
  return {
    _class: 'Date',
    calendar: 0,
    modifier: value.modifier,
    quality: 0,
    dateval: [day, month, year, false],
    sortval: julianDay(year, month, day),
  }
}

/** "about March 1952" — the sentence the record will mean. */
export function describeFuzzyDate(value: FuzzyDateValue): string {
  const date = fuzzyDateToGramps(value)
  if (!date) return ''
  return `${MODIFIER_WORD[value.modifier] ?? ''}${describeQuadruple(date.dateval as number[])}`
}

const describeQuadruple = (quad: (number | boolean)[]): string => {
  const [day, month, year] = quad as number[]
  return [day || '', month ? MONTHS[month - 1] : '', year || ''].filter(Boolean).join(' ')
}

/**
 * A recorded Gramps date, sorted by whether the fuzzy field can hold it.
 *
 * The field speaks a deliberately small dialect: Gregorian, regular quality,
 * modifier On/About/Before/After, one day-month-year. Everything else the
 * desktop app can write — ranges, spans, dual-dated years, text-only dates,
 * other calendars — comes back as `complex` so an edit form can show it
 * read-only instead of silently flattening it into something poorer.
 */
export type FuzzyFromGramps =
  | { kind: 'empty' }
  | { kind: 'simple'; value: FuzzyDateValue }
  | { kind: 'complex'; display: string }

export function fuzzyDateFromGramps(date: unknown): FuzzyFromGramps {
  if (!date || typeof date !== 'object') return { kind: 'empty' }
  const d = date as Partial<GrampsDateValue>
  const dateval = Array.isArray(d.dateval) ? d.dateval : []
  const text = typeof d.text === 'string' ? d.text.trim() : ''

  const simpleShape =
    dateval.length === 4 &&
    (d.calendar ?? 0) === 0 &&
    (d.quality ?? 0) === 0 &&
    (d.modifier ?? 0) >= 0 &&
    (d.modifier ?? 0) <= 3 &&
    dateval[3] !== true &&
    dateval.slice(0, 3).every((part) => typeof part === 'number')

  if (simpleShape) {
    const [day, month, year] = dateval as number[]
    if (!year || year <= 0) {
      // A Date row with no year holds nothing the field could edit; only its
      // text (if any) is worth keeping visible.
      return text ? { kind: 'complex', display: text } : { kind: 'empty' }
    }
    return {
      kind: 'simple',
      value: {
        year: String(year),
        month: month ? String(month) : '',
        day: month && day ? String(day) : '',
        modifier: d.modifier ?? 0,
      },
    }
  }

  if (text) return { kind: 'complex', display: text }
  if (dateval.length === 8) {
    const from = describeQuadruple(dateval.slice(0, 4))
    const to = describeQuadruple(dateval.slice(4, 8))
    const joiner = d.modifier === 5 ? 'to' : 'and'
    const prefix = d.modifier === 5 ? 'from ' : 'between '
    return { kind: 'complex', display: `${prefix}${from} ${joiner} ${to}`.trim() }
  }
  const core = describeQuadruple(dateval)
  return core ? { kind: 'complex', display: core } : { kind: 'empty' }
}

/**
 * A birth/death form pair folded into the shape `person-create` and the
 * event writers take — or nothing, when the user typed nothing.
 */
export function lifeEventFrom(date: FuzzyDateValue, place?: PlaceValue): LifeEventInput | undefined {
  const grampsDate = fuzzyDateToGramps(date)
  if (!grampsDate && !place) return undefined
  return { ...(grampsDate ? { date: grampsDate } : {}), ...(place ? { place } : {}) }
}
