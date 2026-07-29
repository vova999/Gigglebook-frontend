/**
 * Giỗ (death anniversary) derivation from Gramps death dates.
 *
 * v1 computes SOLAR (gregorian) anniversaries — traditional giỗ follows the
 * lunar calendar; that lands in a later phase (amlich conversion in the
 * social backend). Labels must stay honest about this: real data shows the
 * solar date, never a made-up lunar phrase.
 */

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
  /** Next solar anniversary. */
  nextDate: Date
  /** Whole days from `today` (0 = today). */
  daysUntil: number
  /** Which remembrance this is (e.g. 28th). */
  nth: number
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Next occurrence of (m, d) on or after `today`. Feb 29 falls back to
 * Feb 28 in non-leap years.
 */
function nextAnniversary(m: number, d: number, today: Date): Date {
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
  const candidates: GioCandidate[] = []

  for (const record of records) {
    if (!record.y || record.m < 1 || record.m > 12 || record.d < 1 || record.d > 31) {
      continue
    }
    const nextDate = nextAnniversary(record.m, record.d, today)
    const daysUntil = Math.round((startOfDay(nextDate).getTime() - todayStart.getTime()) / DAY_MS)
    if (daysUntil > horizonDays) continue

    candidates.push({
      personHandle: record.personHandle,
      name: record.name,
      deathY: record.y,
      deathM: record.m,
      deathD: record.d,
      nextDate,
      daysUntil,
      nth: nextDate.getFullYear() - record.y,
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

/** "T.5" — Vietnamese-style month tag for the giỗ-ahead rail. */
export function monthTag(date: Date): string {
  return `T.${date.getMonth() + 1}`
}
