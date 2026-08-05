import { describe, expect, it } from 'vitest'
import {
  calendarTag,
  deriveGioCandidates,
  gioSolarDate,
  lunarDateLabel,
  ordinal,
} from '../../lib/home/gio'
import { solarToLunar } from '../../lib/home/amlich'

const TODAY = new Date(2026, 7, 4) // 4 Aug 2026 (solar) = 22/6 ÂL Bính Ngọ

describe('lunar giỗ derivation', () => {
  it('anchors the anniversary to the lunar date, not the solar one', () => {
    // Death 17 Sep 2024 = 15/8 ÂL Giáp Thìn. The 2026 giỗ is 15/8 Bính Ngọ
    // = 25 Sep 2026 — NOT 17 Sep.
    const [candidate] = deriveGioCandidates(
      [{ personHandle: 'p1', name: 'Bà', y: 2024, m: 9, d: 17 }],
      TODAY,
      365
    )
    expect(candidate.calendar).toBe('lunar')
    expect(candidate.lunar).toEqual({ day: 15, month: 8, year: 2024, leap: false })
    expect(candidate.nextDate).toEqual(new Date(2026, 8, 25))
    expect(candidate.nth).toBe(2)
    expect(calendarTag(candidate)).toBe('15/8 ÂL')
  })

  it('rolls to the next lunar year when this year’s date has passed', () => {
    // Death 29 Jan 2025 = 1/1 ÂL Ất Tỵ (Tết). In Aug 2026 the 1/1 Bính Ngọ
    // observance (17 Feb 2026) has passed → next is 1/1 Đinh Mùi 2027.
    const [candidate] = deriveGioCandidates(
      [{ personHandle: 'p2', name: 'Ông', y: 2025, m: 1, d: 29 }],
      TODAY,
      365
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
    expect(candidates[0].daysUntil).toBeLessThanOrEqual(candidates[1].daysUntil)
  })

  it('skips records without a full date', () => {
    expect(
      deriveGioCandidates([{ personHandle: 'x', name: 'X', y: 0, m: 5, d: 1 }], TODAY, 365)
    ).toEqual([])
  })

  it('labels lunar dates, with nhuận for leap months', () => {
    expect(lunarDateLabel({ day: 12, month: 8, year: 2024, leap: false })).toBe('12/8 ÂL')
    expect(lunarDateLabel({ day: 3, month: 6, year: 2025, leap: true })).toBe('3/6 nhuận ÂL')
    expect(ordinal(2)).toBe('2nd')
  })
})
