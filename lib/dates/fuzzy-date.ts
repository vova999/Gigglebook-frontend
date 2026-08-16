/**
 * Gramps fuzzy dates as plain data.
 *
 * A calendar widget assumes you know the day and can click to it; family
 * memory rarely works that way. What people actually know is "1952",
 * "March 1952", "before 1975", "around 1940" — and, for the elders, often a
 * LUNAR date: "ngày 20 tháng 3 âm lịch". So the fuzzy field takes a year
 * first, lets the month and day stay empty, offers the fuzziness
 * (about / before / after) that Gramps records natively, and speaks both
 * calendars.
 *
 * Lunar entry converts to Gregorian at the door: Gramps has no lunisolar
 * calendar type, so the Date row always stores solar. The lunar digits are
 * NOT discarded, though — `lunarStatedDate` surfaces them so the writers
 * can keep the family's exact statement on the event as an attribute
 * (lib/dates/lunar-attribute). A lunar date must be complete
 * (day + month + year) to convert — "tháng 3 âm lịch, year unknown" pins
 * no solar date, so partial lunar entry is refused rather than
 * half-converted.
 *
 * This module is the pure half: the form value, both directions of the wire
 * conversion, and the sentence preview. No React — the add-person page, the
 * add-relative dialog, the edit pages and node-side unit tests all share it.
 *
 * Wire format notes (both were wrong in the older calendar picker):
 *  - `dateval` is [day, month, year, slash] — day FIRST, zeros for parts
 *    not given. Ranges and spans carry EIGHT entries (two quadruples).
 *  - `sortval` is a Julian day number.
 */

import type { GrampsDateValue, LifeEventInput, PlaceValue } from '@/lib/api/person-create'
import { lunarMonthLength, lunarToSolar, solarToLunar, type LunarDate } from '@/lib/home/amlich'
import {
  inLunarRange,
  leapMonthOf,
  lunarLabel,
  lunarMonthLabel,
  lunarReasons,
  lunarYearName,
} from '@/lib/dates/lunar'
import { getLocale, type Locale } from '@/lib/i18n/locale'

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

export type FuzzyCalendar = 'solar' | 'lunar'

/** What the form holds while the user types — strings, so fields can be empty. */
export interface FuzzyDateValue {
  year: string
  month: string // '1'..'12' or ''
  day: string
  modifier: number
  /** Which calendar the digits are typed in; the record always stores solar. */
  calendar: FuzzyCalendar
  /** Lunar only: this month is the leap (nhuận) repetition. */
  leap: boolean
}

export const emptyFuzzyDate: FuzzyDateValue = {
  year: '',
  month: '',
  day: '',
  modifier: 0,
  calendar: 'solar',
  leap: false,
}

export const parseDatePart = (raw: string, max: number): number => {
  const n = parseInt(raw, 10)
  return Number.isFinite(n) && n >= 1 && n <= max ? n : 0
}

/** Gregorian date to Julian day, as Gramps expects in `sortval`. */
export const julianDay = (year: number, month: number, day: number): number =>
  Math.ceil(2440587.5 + Date.UTC(year, (month || 1) - 1, day || 1) / 86400000)

/**
 * How a lunar entry stands: not yet convertible, impossible, or resolved to
 * the solar date the record will hold. The UI leans on `reason` to say WHY a
 * date is refused — "day 30 doesn't exist in that month" teaches the
 * calendar; a dead save button teaches nothing.
 */
export type LunarEntryState =
  | { kind: 'incomplete' }
  | { kind: 'invalid'; reason: string }
  | { kind: 'ok'; solar: { day: number; month: number; year: number }; label: string }

export function lunarEntryState(
  value: FuzzyDateValue,
  locale: Locale = getLocale()
): LunarEntryState {
  const year = parseInt(value.year, 10)
  const month = parseDatePart(value.month, 12)
  const day = parseDatePart(value.day, 30)
  if (!Number.isFinite(year) || year <= 0 || !month || !day) return { kind: 'incomplete' }

  const say = lunarReasons(locale)
  if (!inLunarRange(year)) return { kind: 'invalid', reason: say.range() }

  const yearName = lunarYearName(year)
  if (value.leap && leapMonthOf(year) !== month) {
    return {
      kind: 'invalid',
      reason: say.notLeap(lunarMonthLabel(month, false, locale), yearName),
    }
  }
  // lunarToSolar never refuses an overlong day — day 30 of a 29-day month
  // silently rolls into the next month, so length is checked here.
  if (day > lunarMonthLength(month, year, value.leap)) {
    return {
      kind: 'invalid',
      reason: say.shortMonth(lunarMonthLabel(month, value.leap, locale), yearName),
    }
  }
  const solar = lunarToSolar(day, month, year, value.leap)
  if (!solar) return { kind: 'invalid', reason: say.impossible() }
  const [d, m, y] = solar
  return {
    kind: 'ok',
    solar: { day: d, month: m, year: y },
    label: lunarLabel({ day, month, year, leap: value.leap }, locale),
  }
}

/**
 * A date only counts once it has a year — and a lunar one only once it is
 * complete and real. Either way the record holds Gregorian.
 */
export function fuzzyDateToGramps(value: FuzzyDateValue): GrampsDateValue | undefined {
  if (value.calendar === 'lunar') {
    const state = lunarEntryState(value)
    if (state.kind !== 'ok') return undefined
    const { day, month, year } = state.solar
    return {
      _class: 'Date',
      calendar: 0,
      modifier: value.modifier,
      quality: 0,
      dateval: [day, month, year, false],
      sortval: julianDay(year, month, day),
    }
  }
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

/**
 * The same moment re-expressed in the other calendar. A complete date
 * converts (12/3 ÂL ↔ 14 April, both naming one day); an unfinished one
 * keeps its typed digits and only changes what they will mean — wiping
 * someone's half-typed entry because they touched a toggle is worse than
 * letting the preview explain the new reading.
 */
export function withCalendar(value: FuzzyDateValue, calendar: FuzzyCalendar): FuzzyDateValue {
  if (calendar === value.calendar) return value
  if (calendar === 'lunar') {
    const year = parseInt(value.year, 10)
    const month = parseDatePart(value.month, 12)
    const day = parseDatePart(value.day, 31)
    if (Number.isFinite(year) && year > 0 && month && day && inLunarRange(year)) {
      const lunar = solarToLunar(day, month, year)
      return {
        ...value,
        calendar,
        day: String(lunar.day),
        month: String(lunar.month),
        year: String(lunar.year),
        leap: lunar.leap,
      }
    }
    return { ...value, calendar, leap: false }
  }
  const state = lunarEntryState(value)
  if (state.kind === 'ok') {
    return {
      ...value,
      calendar,
      day: String(state.solar.day),
      month: String(state.solar.month),
      year: String(state.solar.year),
      leap: false,
    }
  }
  return { ...value, calendar, leap: false }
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
        // Records store Gregorian, so editing always seeds in solar mode;
        // the field's toggle re-expresses it as lunar on demand.
        calendar: 'solar',
        leap: false,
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
 * A recorded Gramps date as a sentence — "12 April 1954", "about 1940",
 * "between 1930 and 1935" — or '' when there's nothing to say. For display
 * paths that used to lean on `date.text`, which the app's own writers never
 * set.
 */
export function describeRecordedDate(date: unknown): string {
  const from = fuzzyDateFromGramps(date)
  if (from.kind === 'simple') return describeFuzzyDate(from.value)
  if (from.kind === 'complex') return from.display
  return ''
}

/**
 * The exact lunar digits a lunar-mode entry states, or null (solar mode,
 * incomplete, or invalid). The modifier does not gate this — "about 20/3
 * ÂL" still states 20/3.
 */
export function lunarStatedDate(value: FuzzyDateValue): LunarDate | null {
  if (value.calendar !== 'lunar') return null
  if (lunarEntryState(value).kind !== 'ok') return null
  return {
    day: parseDatePart(value.day, 30),
    month: parseDatePart(value.month, 12),
    year: parseInt(value.year, 10),
    leap: value.leap,
  }
}

/**
 * A birth/death form pair folded into the shape `person-create` and the
 * event writers take — or nothing, when the user typed nothing. A lunar
 * entry carries its stated digits along with the converted date.
 */
export function lifeEventFrom(date: FuzzyDateValue, place?: PlaceValue): LifeEventInput | undefined {
  const grampsDate = fuzzyDateToGramps(date)
  if (!grampsDate && !place) return undefined
  const lunar = lunarStatedDate(date)
  return {
    ...(grampsDate ? { date: grampsDate } : {}),
    ...(lunar ? { lunar } : {}),
    ...(place ? { place } : {}),
  }
}
