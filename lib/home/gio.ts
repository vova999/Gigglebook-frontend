/**
 * Giỗ (death anniversary) derivation from Gramps death dates.
 *
 * Anniversaries follow the LUNAR calendar (âm lịch), as tradition does: the
 * death date is converted to its lunar date once, and each year's observance
 * (chính kỵ) is that lunar day/month mapped back onto the solar calendar.
 * Conventions applied:
 *   · a death in a leap (nhuận) month is observed in the main month;
 *   · lunar day 30 clamps to 29 in years where that month has 29 days.
 * If conversion ever fails (out-of-range date), we fall back to the solar
 * anniversary and the candidate says so via `calendar: 'solar'` — labels must
 * stay honest, never invent a lunar phrase.
 */

import { lunarMonthLength, lunarToSolar, solarToLunar, type LunarDate } from './amlich'

export interface DeathRecord {
  personHandle: string
  name: string
  /** Death date (solar), day/month required for an anniversary. */
  y: number
  m: number
  d: number
}

export interface GioCandidate {
  personHandle: string
  name: string
  deathY: number
  deathM: number
  deathD: number
  /** Which calendar produced nextDate. Lunar unless conversion failed. */
  calendar: 'lunar' | 'solar'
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

    let calendar: 'lunar' | 'solar' = 'lunar'
    let lunar: LunarDate | null = solarToLunar(record.d, record.m, record.y)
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
      // Honest fallback: solar anniversary, labeled as such.
      calendar = 'solar'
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
      lunar,
      nextLunarYear,
      nextDate,
      daysUntil,
      nth:
        calendar === 'lunar' && lunar && nextLunarYear
          ? nextLunarYear - lunar.year
          : nextDate.getFullYear() - record.y,
    })
  }

  return candidates.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name))
}

/** Ordinal label: 1st, 2nd, 3rd, 28th… */
export function ordinal(n: number): string {
  const rem10 = n % 10
  const rem100 = n % 100
  if (rem10 === 1 && rem100 !== 11) return `${n}st`
  if (rem10 === 2 && rem100 !== 12) return `${n}nd`
  if (rem10 === 3 && rem100 !== 13) return `${n}rd`
  return `${n}th`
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

/** "22 May" — solar date label for the altar header. */
export function solarDateLabel(date: Date): string {
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`
}

/** "12/8 ÂL" — lunar day/month label. Leap months get "nhuận". */
export function lunarDateLabel(lunar: LunarDate): string {
  return `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''} ÂL`
}

/**
 * The calendar tag for a candidate's date line: the lunar date when we have
 * one, or an honest "solar" marker on the fallback path.
 */
export function calendarTag(candidate: GioCandidate): string {
  return candidate.calendar === 'lunar' && candidate.lunar
    ? lunarDateLabel(candidate.lunar)
    : 'solar'
}

/** "T.5" — Vietnamese-style month tag for the giỗ-ahead rail. */
export function monthTag(date: Date): string {
  return `T.${date.getMonth() + 1}`
}
