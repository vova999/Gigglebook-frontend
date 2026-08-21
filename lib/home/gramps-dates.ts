/**
 * Tolerant Gramps date extraction — the single choke point for reading
 * dates out of Gramps Web API responses.
 *
 * Two shapes occur in the wild:
 * - Raw objects (events fetched without profile): `date.dateval` is a
 *   quadruple `(day, month, year, slash)` — NOT year-first. Compound dates
 *   (ranges/spans) have 8 entries; we take the first quadruple.
 * - Profile strings (people fetched with `profile=...`): a locale-formatted
 *   string like "1923-05-22", "22 May 1923", or "May 22, 1923".
 *
 * Every year-reading path goes through here, including
 * lib/api/people.ts getPersonBirthYear/getPersonDeathYear — those two used
 * to take `dateval[0]` themselves, which is the DAY on a raw quadruple and
 * undefined on a profile string.
 */

import { getLocale, pick, type Locale } from '@/lib/i18n/locale'

export interface YMD {
  /** Year, always > 0 when returned. */
  y: number
  /** Month 1–12, or 0 when unknown. */
  m: number
  /** Day 1–31, or 0 when unknown. */
  d: number
}

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
}

function monthFromName(name: string): number {
  const key = name.toLowerCase().slice(0, 3)
  for (const [full, num] of Object.entries(MONTHS)) {
    if (full.startsWith(key)) return num
  }
  return 0
}

function fromDateval(dateval: unknown[]): YMD | null {
  if (!Array.isArray(dateval) || dateval.length < 3) return null
  const num = (index: number): number => {
    const value = dateval[index]
    return typeof value === 'number' ? value : 0
  }
  const a = num(0)
  const b = num(1)
  const c = num(2)

  // Canonical Gramps order: (day, month, year)
  if (c > 31) {
    return { y: c, m: b >= 1 && b <= 12 ? b : 0, d: a >= 1 && a <= 31 ? a : 0 }
  }
  // Defensive: year-first payloads (year, month, day)
  if (a > 31) {
    return { y: a, m: b >= 1 && b <= 12 ? b : 0, d: c >= 1 && c <= 31 ? c : 0 }
  }
  return null
}

function fromString(text: string): YMD | null {
  const s = text.trim()
  if (!s) return null

  // ISO-like: 1923-05-22, 1923/05/22, 1923-05
  let m = s.match(/\b(\d{3,4})[-/](\d{1,2})(?:[-/](\d{1,2}))?\b/)
  if (m && Number(m[1]) > 31) {
    return { y: Number(m[1]), m: Number(m[2]) || 0, d: Number(m[3] ?? 0) || 0 }
  }

  // 22 May 1923 / 22. Mai 1923
  m = s.match(/\b(\d{1,2})\.?\s+([A-Za-zÀ-ỹ]+),?\s+(\d{3,4})\b/)
  if (m && Number(m[3]) > 31) {
    return { y: Number(m[3]), m: monthFromName(m[2] ?? ''), d: Number(m[1]) }
  }

  // May 22, 1923
  m = s.match(/\b([A-Za-zÀ-ỹ]+)\.?\s+(\d{1,2}),?\s+(\d{3,4})\b/)
  if (m && Number(m[3]) > 31) {
    return { y: Number(m[3]), m: monthFromName(m[1] ?? ''), d: Number(m[2]) }
  }

  // 22/05/1923 (day-first numeric)
  m = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{3,4})\b/)
  if (m && Number(m[3]) > 31) {
    return { y: Number(m[3]), m: Number(m[2]) || 0, d: Number(m[1]) || 0 }
  }

  // Last resort: a bare year anywhere in the string
  m = s.match(/\b(\d{4})\b/)
  if (m) {
    return { y: Number(m[1]), m: 0, d: 0 }
  }

  return null
}

/**
 * Extract {y, m, d} from anything Gramps-date-shaped (raw date object,
 * dateval array, or formatted string). Returns null when no year is found.
 */
export function extractYMD(dateLike: unknown): YMD | null {
  if (dateLike == null) return null

  if (typeof dateLike === 'string') {
    return fromString(dateLike)
  }

  if (Array.isArray(dateLike)) {
    return fromDateval(dateLike)
  }

  if (typeof dateLike === 'object') {
    const obj = dateLike as Record<string, unknown>
    if (Array.isArray(obj.dateval)) {
      return fromDateval(obj.dateval as unknown[])
    }
    if (typeof obj.date === 'string' || (obj.date && typeof obj.date === 'object')) {
      return extractYMD(obj.date)
    }
  }

  return null
}

/**
 * Extract just the year, or null.
 */
export function extractYear(dateLike: unknown): number | null {
  return extractYMD(dateLike)?.y ?? null
}

const MONTH_NAMES = [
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

/**
 * A partial date in words. English names its months; Vietnamese counts them
 * and marks each part — "ngày 30 tháng 4 năm 1975" — so the two forms are
 * built separately rather than by translating a word at a time.
 */
const YMD_LABEL: Record<Locale, (ymd: YMD) => string> = {
  en: (ymd) => {
    const month = ymd.m >= 1 && ymd.m <= 12 ? MONTH_NAMES[ymd.m - 1] : ''
    return [ymd.d || '', month, ymd.y].filter(Boolean).join(' ')
  },
  vi: (ymd) => {
    const month = ymd.m >= 1 && ymd.m <= 12 ? `tháng ${ymd.m}` : ''
    const day = ymd.d ? `ngày ${ymd.d}` : ''
    // A bare year stands alone; "năm" only helps once something precedes it.
    const year = ymd.y ? (day || month ? `năm ${ymd.y}` : String(ymd.y)) : ''
    return [day, month, year].filter(Boolean).join(' ')
  },
}

/** "30 April 1975", "April 1975", or "1975" — whatever precision is there. */
export function formatYMD(ymd: YMD | null, locale: Locale = getLocale()): string {
  if (!ymd) return ''
  return pick(YMD_LABEL, locale)(ymd)
}

/**
 * Anything Gramps-date-shaped as readable words. Profile strings arrive as
 * ISO ("1975-04-30"), which is for machines; display paths that used to fall
 * back to the bare year lost the month and day the record holds.
 */
export function formatDateLike(dateLike: unknown): string {
  return formatYMD(extractYMD(dateLike))
}
