import { describe, expect, it } from 'vitest'
import {
  calendarTag,
  deriveGioCandidates,
  gioSolarDate,
  lunarDateLabel,
  monthTag,
  ordinal,
  solarDateLabel,
} from '../../lib/home/gio'
import { solarToLunar } from '../../lib/home/amlich'

const TODAY = new Date(2026, 7, 4) // 4 Aug 2026 (solar) = 22/6 ÂL Bính Ngọ

/**
 * The first candidate, insisted upon. Indexing yields `T | undefined` under
 * noUncheckedIndexedAccess, and a missing candidate is a test failure worth
 * naming — not an `undefined` that turns every following expect into noise.
 */
function first<T>(items: T[], what = 'candidate'): T {
  const [item] = items
  if (!item) throw new Error(`expected at least one ${what}`)
  return item
}

describe('lunar giỗ derivation', () => {
  it('anchors the anniversary to the lunar date, not the solar one', () => {
    // Death 17 Sep 2024 = 15/8 ÂL Giáp Thìn. The 2026 giỗ is 15/8 Bính Ngọ
    // = 25 Sep 2026 — NOT 17 Sep.
    const candidate = first(
      deriveGioCandidates([{ personHandle: 'p1', name: 'Bà', y: 2024, m: 9, d: 17 }], TODAY, 365)
    )
    expect(candidate.calendar).toBe('lunar')
    expect(candidate.lunar).toEqual({ day: 15, month: 8, year: 2024, leap: false })
    expect(candidate.nextDate).toEqual(new Date(2026, 8, 25))
    expect(candidate.nth).toBe(2)
    expect(calendarTag(candidate, 'en')).toBe('Lunar 15/8')
    expect(calendarTag(candidate, 'vi')).toBe('15/8 ÂL')
  })

  it('anchors to the STATED lunar date when the family recorded one', () => {
    // Solar date deliberately one day off (18 Sep, not 17): only the stated
    // 15/8 can produce 25 Sep 2026 — derivation from 18 Sep would give 16/8.
    const candidate = first(
      deriveGioCandidates(
        [
          {
            personHandle: 'p1',
            name: 'Bà',
            y: 2024,
            m: 9,
            d: 18,
            statedLunar: { day: 15, month: 8, year: 2024, leap: false },
          },
        ],
        TODAY,
        365
      )
    )
    expect(candidate.lunar).toEqual({ day: 15, month: 8, year: 2024, leap: false })
    expect(candidate.nextDate).toEqual(new Date(2026, 8, 25))
    expect(calendarTag(candidate, 'en')).toBe('Lunar 15/8')
  })

  it('rolls to the next lunar year when this year’s date has passed', () => {
    // Death 29 Jan 2025 = 1/1 ÂL Ất Tỵ (Tết). In Aug 2026 the 1/1 Bính Ngọ
    // observance (17 Feb 2026) has passed → next is 1/1 Đinh Mùi 2027.
    const candidate = first(
      deriveGioCandidates([{ personHandle: 'p2', name: 'Ông', y: 2025, m: 1, d: 29 }], TODAY, 365)
    )
    expect(candidate.nextLunarYear).toBe(2027)
    expect(candidate.nextDate.getFullYear()).toBe(2027)
    expect(candidate.nth).toBe(2)
  })

  it('observes a leap-month death in the main month', () => {
    // 25 Jul 2025 = 1/6-nhuận ÂL Ất Tỵ. Giỗ in 2026 = 1/6 (main month).
    const deathLunar = solarToLunar(25, 7, 2025)
    expect(deathLunar.leap).toBe(true)
    const gio2026 = gioSolarDate(deathLunar, 2026)!
    const backToLunar = solarToLunar(
      gio2026.getDate(),
      gio2026.getMonth() + 1,
      gio2026.getFullYear()
    )
    expect(backToLunar).toEqual({ day: 1, month: 6, year: 2026, leap: false })
  })

  it('clamps lunar day 30 in short months', () => {
    // Whatever year: day 30 in a 29-day month observes on day 29.
    const gio = gioSolarDate({ day: 30, month: 4, year: 2020, leap: false }, 2026)!
    const lunar = solarToLunar(gio.getDate(), gio.getMonth() + 1, gio.getFullYear())
    expect(lunar.month).toBe(4)
    expect([29, 30]).toContain(lunar.day)
  })

  it('sorts soonest first and respects the horizon', () => {
    const candidates = deriveGioCandidates(
      [
        { personHandle: 'a', name: 'A', y: 2000, m: 9, d: 1 },
        { personHandle: 'b', name: 'B', y: 2000, m: 8, d: 20 },
        { personHandle: 'c', name: 'C', y: 2000, m: 7, d: 1 }, // ~11 months out
      ],
      TODAY,
      120
    )
    expect(candidates.map((c) => c.personHandle)).toEqual(['b', 'a'])
    expect(first(candidates).daysUntil).toBeLessThanOrEqual(
      first(candidates.slice(1), 'second candidate').daysUntil
    )
  })

  it('skips records without a full date', () => {
    expect(
      deriveGioCandidates([{ personHandle: 'x', name: 'X', y: 0, m: 5, d: 1 }], TODAY, 365)
    ).toEqual([])
  })

  it('tags the rail month in the app’s language, never "T.8" in English', () => {
    const august = new Date(2026, 7, 16)
    expect(monthTag(august, 'en')).toBe('Aug')
    expect(monthTag(august, 'vi')).toBe('T.8')
    expect(solarDateLabel(august, 'en')).toBe('16 Aug')
    expect(solarDateLabel(august, 'vi')).toBe('16/8')
  })

  it('labels lunar dates in the app’s language, marking leap months', () => {
    expect(lunarDateLabel({ day: 12, month: 8, year: 2024, leap: false }, 'en')).toBe('Lunar 12/8')
    expect(lunarDateLabel({ day: 3, month: 6, year: 2025, leap: true }, 'en')).toBe(
      'Lunar 3/6 (leap)'
    )
    expect(lunarDateLabel({ day: 12, month: 8, year: 2024, leap: false }, 'vi')).toBe('12/8 ÂL')
    expect(lunarDateLabel({ day: 3, month: 6, year: 2025, leap: true }, 'vi')).toBe('3/6 nhuận ÂL')
    expect(ordinal(2)).toBe('2nd')
  })
})

describe('solar observance', () => {
  it('keeps the anniversary on the same solar date every year', () => {
    // Death 14 Mar 1980; 14 Mar 2026 has passed by August → 14 Mar 2027,
    // and never a moving lunar projection.
    const candidate = first(
      deriveGioCandidates(
        [{ personHandle: 'w', name: 'Grandpa', y: 1980, m: 3, d: 14, observance: 'solar' }],
        TODAY,
        365
      )
    )
    expect(candidate.calendar).toBe('solar')
    expect(candidate.fallback).toBe(false)
    expect(candidate.lunar).toBeNull()
    expect(candidate.nextDate).toEqual(new Date(2027, 2, 14))
    expect(candidate.nth).toBe(47) // counted in solar years
    expect(calendarTag(candidate, 'en')).toBe('Solar')
    expect(calendarTag(candidate, 'vi')).toBe('DL')
  })

  it('outranks a stated lunar date — the chosen calendar governs', () => {
    const candidate = first(
      deriveGioCandidates(
        [
          {
            personHandle: 'w',
            name: 'X',
            y: 2024,
            m: 9,
            d: 18,
            statedLunar: { day: 15, month: 8, year: 2024, leap: false },
            observance: 'solar',
          },
        ],
        TODAY,
        365
      )
    )
    expect(candidate.calendar).toBe('solar')
    expect(candidate.lunar).toBeNull()
    expect(candidate.nextDate).toEqual(new Date(2026, 8, 18)) // fixed 18 Sep
  })

  it('clamps a Feb-29 death to Feb 28 in non-leap years', () => {
    const candidate = first(
      deriveGioCandidates(
        [{ personHandle: 'w', name: 'X', y: 2020, m: 2, d: 29, observance: 'solar' }],
        TODAY,
        365
      )
    )
    expect(candidate.nextDate).toEqual(new Date(2027, 1, 28))
  })

  it('leaves lunar candidates untouched, fallback false', () => {
    // The same record as the base lunar test, explicit and defaulted alike.
    for (const observance of ['lunar', undefined] as const) {
      const candidate = first(
        deriveGioCandidates(
          [{ personHandle: 'p1', name: 'Bà', y: 2024, m: 9, d: 17, observance }],
          TODAY,
          365
        )
      )
      expect(candidate.calendar).toBe('lunar')
      expect(candidate.fallback).toBe(false)
      expect(candidate.nextDate).toEqual(new Date(2026, 8, 25))
    }
  })
})
