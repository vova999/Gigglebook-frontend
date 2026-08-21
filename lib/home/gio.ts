/**
 * Giỗ (death anniversary) derivation from Gramps death dates.
 *
 * Anniversaries follow the LUNAR calendar (âm lịch) by default, as tradition
 * does: the death's lunar date — the one the family STATED when it was
 * entered in lunar mode (see lib/dates/lunar-attribute), or else the one
 * derived from the solar record — anchors each year's observance (chính kỵ),
 * mapped back onto the solar calendar.
 * Conventions applied:
 *   · a death in a leap (nhuận) month is observed in the main month;
 *   · lunar day 30 clamps to 29 in years where that month has 29 days.
 *
 * A record can instead choose SOLAR observance (see lib/dates/remembrance) —
 * a family with Western roots remembers on the same solar date every year —
 * and then no lunar anchor is involved at all. If lunar conversion ever
 * fails (out-of-range date), we fall back to the solar anniversary too, but
 * flagged `fallback: true` — a data problem, not a choice. Either way the
 * candidate says `calendar: 'solar'` — labels must stay honest, never invent
 * a lunar phrase.
 */

import { lunarMonthLength, lunarToSolar, solarToLunar, type LunarDate } from './amlich'
import type { Observance } from '@/lib/dates/remembrance'
import { calendarName, lunarDateLabel } from '@/lib/dates/lunar'
import { getLocale, pick, type Locale } from '@/lib/i18n/locale'
import type { Portrait } from '@/lib/people/portrait'

// Re-exported so the giỗ surfaces keep one import for their labels; the
// implementation now lives with the rest of the lunar vocabulary.
export { lunarDateLabel } from '@/lib/dates/lunar'

export interface DeathRecord {
  personHandle: string
  name: string
  /** Death date (solar), day/month required for an anniversary. */
  y: number
  m: number
  d: number
  /**
   * The lunar death date as the family stated it (the event's 'Lunar date'
   * attribute), when one is stored. A stated date anchors the giỗ directly,
   * outranking derivation from the solar date.
   */
  statedLunar?: LunarDate | null
  /**
   * Which calendar this person's anniversary follows (the event's
   * 'Remembrance calendar' attribute). Undefined means lunar — the default.
   * A solar observance outranks everything lunar, stated dates included.
   */
  observance?: Observance
  /**
   * Their photograph, when the tree holds one. The altar is a place for a
   * face; a silhouette there should mean "no photo of them exists yet", not
   * "nobody bothered to look".
   */
  portrait?: Portrait | null
}

export interface GioCandidate {
  personHandle: string
  name: string
  deathY: number
  deathM: number
  deathD: number
  /** Which calendar produced nextDate — chosen solar, or lunar failure. */
  calendar: 'lunar' | 'solar'
  /** True only when lunar was intended but conversion failed — a data
   * problem, unlike a record that CHOSE solar observance. */
  fallback: boolean
  /** Death date on the lunar calendar (when calendar === 'lunar'). */
  lunar: LunarDate | null
  /** Lunar year of the upcoming observance (when calendar === 'lunar'). */
  nextLunarYear: number | null
  /** Next observance on the solar calendar (what you put in your diary). */
  nextDate: Date
  /** Whole days from `today` (0 = today). */
  daysUntil: number
  /** Which remembrance this is (e.g. 28th) — counted in lunar years. */
  nth: number
  /** Their photograph, when the tree holds one (see DeathRecord.portrait). */
  portrait?: Portrait | null
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Solar date of this person's giỗ in lunar year `targetYear`.
 * Applies the main-month and day-30 conventions.
 */
export function gioSolarDate(deathLunar: LunarDate, targetYear: number): Date | null {
  const day = Math.min(deathLunar.day, lunarMonthLength(deathLunar.month, targetYear, false))
  const solar = lunarToSolar(day, deathLunar.month, targetYear, false)
  if (!solar) return null
  const [d, m, y] = solar
  return new Date(y, m - 1, d)
}

/**
 * Next solar occurrence of (m, d) on or after `today`. Feb 29 falls back to
 * Feb 28 in non-leap years. Fallback path only.
 */
function nextSolarAnniversary(m: number, d: number, today: Date): Date {
  const build = (year: number) => {
    const date = new Date(year, m - 1, d)
    // JS rolls invalid dates over (Feb 29 → Mar 1); clamp instead.
    if (date.getMonth() !== m - 1) {
      return new Date(year, m - 1 + 1, 0) // last day of month m
    }
    return date
  }
  const thisYear = build(today.getFullYear())
  return thisYear >= startOfDay(today) ? thisYear : build(today.getFullYear() + 1)
}

/**
 * Derive upcoming giỗ candidates within `horizonDays`, soonest first.
 */
export function deriveGioCandidates(
  records: DeathRecord[],
  today: Date = new Date(),
  horizonDays: number = 120
): GioCandidate[] {
  const todayStart = startOfDay(today)
  const todayLunar = solarToLunar(today.getDate(), today.getMonth() + 1, today.getFullYear())
  const candidates: GioCandidate[] = []

  for (const record of records) {
    if (!record.y || record.m < 1 || record.m > 12 || record.d < 1 || record.d > 31) {
      continue
    }

    const wantsSolar = record.observance === 'solar'
    let calendar: 'lunar' | 'solar' = wantsSolar ? 'solar' : 'lunar'
    let fallback = false
    // The family's stated lunar date governs when one exists; derivation
    // from the solar record is the fallback. A record that CHOSE solar
    // observance never gets a lunar anchor at all.
    let lunar: LunarDate | null = wantsSolar
      ? null
      : (record.statedLunar ?? solarToLunar(record.d, record.m, record.y))
    let nextDate: Date | null = null
    let nextLunarYear: number | null = null

    if (lunar) {
      // The upcoming observance is in this lunar year or the next.
      for (const targetYear of [todayLunar.year, todayLunar.year + 1]) {
        const date = gioSolarDate(lunar, targetYear)
        if (date && date >= todayStart) {
          nextDate = date
          nextLunarYear = targetYear
          break
        }
      }
    }

    if (!nextDate) {
      // Solar anniversary: the record's own choice, or — when a lunar
      // record's conversion failed — the honest fallback, flagged as such.
      calendar = 'solar'
      fallback = !wantsSolar
      lunar = null
      nextDate = nextSolarAnniversary(record.m, record.d, today)
    }

    const daysUntil = Math.round((startOfDay(nextDate).getTime() - todayStart.getTime()) / DAY_MS)
    if (daysUntil > horizonDays) continue

    candidates.push({
      personHandle: record.personHandle,
      name: record.name,
      deathY: record.y,
      deathM: record.m,
      deathD: record.d,
      calendar,
      fallback,
      lunar,
      nextLunarYear,
      nextDate,
      daysUntil,
      nth:
        calendar === 'lunar' && lunar && nextLunarYear
          ? nextLunarYear - lunar.year
          : nextDate.getFullYear() - record.y,
      portrait: record.portrait ?? null,
    })
  }

  return candidates.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name))
}

/**
 * Ordinal label: 1st, 2nd, 3rd, 28th… — or "thứ 28", which is how a
 * Vietnamese sentence counts a giỗ. The suffix rules are English-only
 * grammar, so they belong behind the locale like every other word here.
 */
const ORDINAL: Record<Locale, (n: number) => string> = {
  en: (n) => {
    const rem10 = n % 10
    const rem100 = n % 100
    if (rem10 === 1 && rem100 !== 11) return `${n}st`
    if (rem10 === 2 && rem100 !== 12) return `${n}nd`
    if (rem10 === 3 && rem100 !== 13) return `${n}rd`
    return `${n}th`
  },
  vi: (n) => `thứ ${n}`,
}

export function ordinal(n: number, locale: Locale = getLocale()): string {
  return pick(ORDINAL, locale)(n)
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** "22 May" / "22/5" — solar date label for the altar header. */
const SOLAR_DATE: Record<Locale, (date: Date) => string> = {
  en: (date) => `${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`,
  vi: (date) => `${date.getDate()}/${date.getMonth() + 1}`,
}

export function solarDateLabel(date: Date, locale: Locale = getLocale()): string {
  return pick(SOLAR_DATE, locale)(date)
}

/**
 * The calendar tag for a candidate's date line: the lunar date when we have
 * one, or an honest solar marker on the fallback path. Both come from the
 * shared label layer, so the tag speaks the app's language rather than
 * dropping "12/8 ÂL" into an English line beside "28th remembrance".
 */
export function calendarTag(candidate: GioCandidate, locale: Locale = getLocale()): string {
  return candidate.calendar === 'lunar' && candidate.lunar
    ? lunarDateLabel(candidate.lunar, locale)
    : calendarName('solar', locale)
}

/**
 * The month under the day number in the giỗ-ahead rail. "T.5" is short for
 * "Tháng 5" and means nothing to an English reader, so it is the Vietnamese
 * form — English gets the month's own abbreviation.
 */
const MONTH_TAG: Record<Locale, (date: Date) => string> = {
  en: (date) => MONTH_SHORT[date.getMonth()] ?? '',
  vi: (date) => `T.${date.getMonth() + 1}`,
}

export function monthTag(date: Date, locale: Locale = getLocale()): string {
  return pick(MONTH_TAG, locale)(date)
}
