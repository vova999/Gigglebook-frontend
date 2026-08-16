/**
 * Lunar (âm lịch) presentation — how a lunar date is SAID, in whichever
 * language the app is speaking.
 *
 * The conversion mathematics live in lib/home/amlich; this module owns the
 * words. Records always store a Gregorian Date; a date entered in lunar
 * mode additionally keeps the family's exact statement as an event
 * attribute (lib/dates/lunar-attribute), and labels are derived from the
 * solar record wherever no statement exists.
 *
 * On language: "ÂL"/"DL" are abbreviations of âm lịch and dương lịch, and
 * they are unreadable to someone who does not already know the words — so
 * they are the VIETNAMESE labels, not the labels. English says "Lunar" and
 * "Solar". Per lib/i18n/locale, the app speaks one language at a time and
 * never doubles a label with its own translation.
 *
 * What stays untranslated is the can-chi year name (Ất Mão, Giáp Thìn): it
 * is the year's proper name, the way a family actually refers to it, and it
 * has no English equivalent — "Wood Cat year" would be an invention, and
 * Vietnamese Mão is a cat where the Chinese branch is a rabbit.
 */

import { lunarToSolar, solarToLunar, type LunarDate } from '@/lib/home/amlich'
import { extractYMD } from '@/lib/home/gramps-dates'
import { getLocale, pick, type Locale } from '@/lib/i18n/locale'

export type { LunarDate } from '@/lib/home/amlich'

/** The ten heavenly stems (thiên can) — proper names, not translated. */
export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const

/** The twelve earthly branches (địa chi) — proper names, not translated. */
export const CHI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const

export type CalendarKind = 'solar' | 'lunar'

/** The calendar's name on a control face, where space is tight. */
const CALENDAR_SHORT: Record<Locale, Record<CalendarKind, string>> = {
  en: { solar: 'Solar', lunar: 'Lunar' },
  vi: { solar: 'DL', lunar: 'ÂL' },
}

/**
 * The calendar's full name, for a tooltip or a caption. The English lunar
 * entry names âm lịch because "lunar calendar" alone is ambiguous — Islamic,
 * Hebrew and Chinese calendars are all lunar — and this is specifically the
 * Vietnamese one. That is identification, not a doubled label.
 */
const CALENDAR_FULL: Record<Locale, Record<CalendarKind, string>> = {
  en: { solar: 'Solar calendar', lunar: 'Lunar calendar (âm lịch)' },
  vi: { solar: 'Dương lịch', lunar: 'Âm lịch' },
}

/** Lunar months have numbers, not names, and one of them can repeat. */
const MONTH_LABEL: Record<Locale, (month: number, leap: boolean) => string> = {
  en: (month, leap) => `Month ${month}${leap ? ' (leap)' : ''}`,
  vi: (month, leap) => `Tháng ${month}${leap ? ' nhuận' : ''}`,
}

/** "20/3" — with the leap marker attached when the month is a nhuận repeat. */
const DAY_MONTH: Record<Locale, (day: number, month: number, leap: boolean) => string> = {
  en: (day, month, leap) => `${day}/${month}${leap ? ' (leap)' : ''}`,
  vi: (day, month, leap) => `${day}/${month}${leap ? ' nhuận' : ''}`,
}

/**
 * A lunar date, marked as lunar. English leads with the calendar because a
 * bare "20/3" would read as a solar date; Vietnamese closes with ÂL, which
 * is how the calendar is written there.
 */
const DATE_LABEL: Record<Locale, (dayMonth: string, yearName: string) => string> = {
  en: (dayMonth, yearName) => `Lunar ${dayMonth}${yearName ? ` ${yearName}` : ''}`,
  vi: (dayMonth, yearName) => `${dayMonth}${yearName ? ` ${yearName}` : ''} ÂL`,
}

/**
 * Why a typed lunar date cannot be recorded. These teach the calendar —
 * "Month 1 Giáp Thìn has only 29 days" tells you something a disabled save
 * button never could. `month` arrives already localized.
 */
const REASONS: Record<
  Locale,
  {
    range: () => string
    notLeap: (month: string, yearName: string) => string
    shortMonth: (month: string, yearName: string) => string
    impossible: () => string
  }
> = {
  en: {
    range: () => 'Lunar dates convert reliably only for the years 1800–2199.',
    notLeap: (month, yearName) => `${month} is not a leap month in ${yearName}.`,
    shortMonth: (month, yearName) => `${month} ${yearName} has only 29 days.`,
    impossible: () => 'This lunar date has no solar counterpart.',
  },
  vi: {
    range: () => 'Chỉ chuyển đổi âm lịch chính xác cho các năm 1800–2199.',
    notLeap: (month, yearName) => `${month} không phải tháng nhuận năm ${yearName}.`,
    shortMonth: (month, yearName) => `${month} năm ${yearName} chỉ có 29 ngày.`,
    impossible: () => 'Ngày âm lịch này không có ngày dương lịch tương ứng.',
  },
}

/**
 * A stored lunar date that no longer matches the event's solar date — the
 * solar side was edited elsewhere without touching the family's statement.
 * The hint names both facts and says which one the altar follows.
 */
const MISMATCH_HINT: Record<Locale, (stated: string) => string> = {
  en: (stated) =>
    `The family recorded this date as ${stated}, which no longer matches the solar date on this event. The stated lunar date still governs the giỗ.`,
  vi: (stated) =>
    `Ngày này được ghi là ${stated}, không còn khớp với ngày dương lịch của sự kiện. Ngày âm lịch đã ghi vẫn được dùng để tính giỗ.`,
}

/** Why a half-typed lunar date shows no conversion yet. */
const INCOMPLETE_HINT: Record<Locale, string> = {
  en: 'A lunar date needs day, month and year to convert — switch to Solar if only part is known.',
  vi: 'Ngày âm lịch cần đủ ngày, tháng và năm để chuyển đổi — chọn DL nếu chỉ biết một phần.',
}

/** "Solar" / "Lunar" — the calendar toggle's face. */
export function calendarName(kind: CalendarKind, locale: Locale = getLocale()): string {
  return pick(CALENDAR_SHORT, locale)[kind]
}

/** "Lunar calendar (âm lịch)" — the tooltip behind the short name. */
export function calendarFullName(kind: CalendarKind, locale: Locale = getLocale()): string {
  return pick(CALENDAR_FULL, locale)[kind]
}

/**
 * Label on the death event's observance toggle — which calendar this
 * person's anniversary follows. The toggle's faces reuse `calendarName`.
 */
const REMEMBRANCE: Record<Locale, string> = {
  en: 'Remembered by',
  vi: 'Ngày giỗ theo',
}

export function remembranceLabel(locale: Locale = getLocale()): string {
  return pick(REMEMBRANCE, locale)
}

/** "Month 6 (leap)" / "Tháng 6 nhuận" — a lunar month in a picker. */
export function lunarMonthLabel(
  month: number,
  leap: boolean,
  locale: Locale = getLocale()
): string {
  return pick(MONTH_LABEL, locale)(month, leap)
}

export function lunarIncompleteHint(locale: Locale = getLocale()): string {
  return pick(INCOMPLETE_HINT, locale)
}

export function lunarMismatchHint(stated: LunarDate, locale: Locale = getLocale()): string {
  return pick(MISMATCH_HINT, locale)(lunarLabel(stated, locale))
}

export function lunarReasons(locale: Locale = getLocale()) {
  return pick(REASONS, locale)
}

/**
 * The amlich engine is validated for roughly 1800–2199; outside that the
 * astronomy drifts, and a wrong lunar date on an altar is worse than none.
 */
export function inLunarRange(year: number): boolean {
  return year >= 1800 && year <= 2199
}

/** "Giáp Thìn" — the can-chi name of a lunar year (1984 → Giáp Tý). */
export function lunarYearName(year: number): string {
  // Offsets anchor the cycle: 1984 is Giáp Tý, the start of a sexagenary
  // round, and (1984+6)%10 = 0, (1984+8)%12 = 0.
  return `${CAN[(year + 6) % 10]} ${CHI[(year + 8) % 12]}`
}

/** "Lunar 20/3 Ất Mão" / "20/3 Ất Mão ÂL" — the full reading of a date. */
export function lunarLabel(lunar: LunarDate, locale: Locale = getLocale()): string {
  const dayMonth = pick(DAY_MONTH, locale)(lunar.day, lunar.month, lunar.leap)
  return pick(DATE_LABEL, locale)(dayMonth, lunarYearName(lunar.year))
}

/**
 * "Lunar 12/8" / "12/8 ÂL" — day and month only, for the giỗ chips where
 * the year is either implied or shown separately.
 */
export function lunarDateLabel(lunar: LunarDate, locale: Locale = getLocale()): string {
  const dayMonth = pick(DAY_MONTH, locale)(lunar.day, lunar.month, lunar.leap)
  return pick(DATE_LABEL, locale)(dayMonth, '')
}

/**
 * The lunar reading of a full solar date, or null when day or month is
 * unknown — a partial date has no single lunar counterpart, and guessing
 * one would put wrong dates on an altar.
 */
export function lunarEchoOf(
  y: number,
  m: number,
  d: number,
  locale: Locale = getLocale()
): string | null {
  if (!y || !m || !d || !inLunarRange(y)) return null
  return lunarLabel(solarToLunar(d, m, y), locale)
}

/**
 * Lunar reading of anything Gramps-date-shaped — raw date object, dateval
 * array, or formatted string (see extractYMD). Null unless a full solar
 * day-month-year can be read out of it.
 */
export function lunarEcho(dateLike: unknown, locale: Locale = getLocale()): string | null {
  const ymd = extractYMD(dateLike)
  return ymd ? lunarEchoOf(ymd.y, ymd.m, ymd.d, locale) : null
}

/**
 * Which month (1–12) repeats as nhuận in this lunar year, or null in the
 * common 12-month year. lunarToSolar quietly IGNORES the leap flag in
 * 12-month years (it only refuses a wrong leap month inside 13-month
 * spans), so only an answer that reads back as the leap month it claims to
 * be counts.
 */
export function leapMonthOf(year: number): number | null {
  if (!inLunarRange(year)) return null
  for (let month = 1; month <= 12; month++) {
    const solar = lunarToSolar(1, month, year, true)
    if (!solar) continue
    const [d, m, y] = solar
    const back = solarToLunar(d, m, y)
    if (back.leap && back.month === month && back.year === year) return month
  }
  return null
}
