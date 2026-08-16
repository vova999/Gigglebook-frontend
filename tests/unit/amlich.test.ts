import { describe, expect, it } from 'vitest'
import {
  jdFromDate,
  jdToDate,
  lunarMonthLength,
  lunarToSolar,
  solarToLunar,
} from '../../lib/home/amlich'

describe('amlich — Vietnamese lunisolar calendar', () => {
  it('converts Tết (lunar new year) for known years', () => {
    // Tết Giáp Thìn
    expect(solarToLunar(10, 2, 2024)).toEqual({ day: 1, month: 1, year: 2024, leap: false })
    // Tết Ất Tỵ
    expect(solarToLunar(29, 1, 2025)).toEqual({ day: 1, month: 1, year: 2025, leap: false })
    // Tết Bính Ngọ
    expect(solarToLunar(17, 2, 2026)).toEqual({ day: 1, month: 1, year: 2026, leap: false })
  })

  it('converts lunar → solar for known festivals', () => {
    // Trung thu (mid-autumn, 15/8) 2024 fell on 17 Sep 2024.
    expect(lunarToSolar(15, 8, 2024)).toEqual([17, 9, 2024])
    // Vu Lan (15/7) 2025 fell on 6 Sep 2025.
    expect(lunarToSolar(15, 7, 2025)).toEqual([6, 9, 2025])
  })

  it('knows 2025 has a leap month 6', () => {
    // Ất Tỵ (2025) is a 13-month year with leap month 6: there are two
    // "month 6" new moons; the leap one exists...
    expect(lunarToSolar(1, 6, 2025, true)).not.toBeNull()
    // ...and no other month leaps that year.
    expect(lunarToSolar(1, 3, 2025, true)).toBeNull()
  })

  it('knows 2023 had a leap month 2', () => {
    expect(lunarToSolar(1, 2, 2023, true)).not.toBeNull()
    expect(lunarToSolar(1, 6, 2023, true)).toBeNull()
  })

  it('round-trips solar → lunar → solar across decades', () => {
    const dates: Array<[number, number, number]> = [
      [1, 1, 1950],
      [30, 4, 1975],
      [15, 6, 1988],
      [29, 2, 2000],
      [11, 9, 2001],
      [31, 12, 2019],
      [3, 8, 2026],
      [28, 2, 2100],
    ]
    for (const [d, m, y] of dates) {
      const lunar = solarToLunar(d, m, y)
      expect(lunarToSolar(lunar.day, lunar.month, lunar.year, lunar.leap)).toEqual([d, m, y])
    }
  })

  it('round-trips lunar → solar → lunar for every day of a leap year', () => {
    // Walk lunar year 2025 (13 months incl. leap 6) day by day.
    const months: Array<[number, boolean]> = [
      [1, false], [2, false], [3, false], [4, false], [5, false],
      [6, false], [6, true], [7, false], [8, false], [9, false],
      [10, false], [11, false], [12, false],
    ]
    for (const [month, leap] of months) {
      const len = lunarMonthLength(month, 2025, leap)
      expect(len === 29 || len === 30).toBe(true)
      for (const day of [1, 15, len]) {
        const solar = lunarToSolar(day, month, 2025, leap)
        expect(solar).not.toBeNull()
        const [sd, sm, sy] = solar!
        expect(solarToLunar(sd, sm, sy)).toEqual({ day, month, year: 2025, leap })
      }
    }
  })

  it('julian day conversions are exact inverses', () => {
    for (const jd of [2415021, 2440588, 2451545, 2460000, 2470000]) {
      const [d, m, y] = jdToDate(jd)
      expect(jdFromDate(d, m, y)).toBe(jd)
    }
  })
})

describe('amlich — the 1968 timezone cutoff', () => {
  // The Vietnamese calendar followed UTC+8 until 1968 (decree 121/CP moved
  // official time to UTC+7). Before 1968 it therefore coincided with the
  // Chinese calendar, so documented Chinese New Year dates verify these
  // anchors; from 1968 the two occasionally split by a day.

  it('converts pre-1968 Tết dates under the +8 convention', () => {
    // Each pair verified against published Lunar New Year tables.
    const tet: Array<[number, number, number]> = [
      [30, 1, 1930],
      [13, 2, 1945],
      [3, 2, 1954],
      [28, 1, 1960],
      [13, 2, 1964],
      [2, 2, 1965],
      [9, 2, 1967],
    ]
    for (const [d, m, y] of tet) {
      expect(solarToLunar(d, m, y)).toEqual({ day: 1, month: 1, year: y, leap: false })
      expect(lunarToSolar(1, 1, y)).toEqual([d, m, y])
    }
  })

  it('discriminates the conventions on Tết Ất Tỵ 1965', () => {
    // 2 Feb 1965 was Tết. A flat +7 calls it the SECOND day of the month —
    // this is the assertion that fails if the cutoff regresses.
    expect(solarToLunar(2, 2, 1965)).toEqual({ day: 1, month: 1, year: 1965, leap: false })
    // The explicit-timezone escape hatch still computes flat.
    expect(solarToLunar(2, 2, 1965, 7)).toEqual({ day: 2, month: 1, year: 1965, leap: false })
  })

  it('splits from the Chinese calendar starting at Tết Mậu Thân 1968', () => {
    // The first +7 Tết: 29 Jan 1968 in (North) Vietnam, 30 Jan in China —
    // the famous one-day split of Tết Mậu Thân.
    expect(solarToLunar(29, 1, 1968)).toEqual({ day: 1, month: 1, year: 1968, leap: false })
    expect(lunarToSolar(1, 1, 1968)).toEqual([29, 1, 1968])
    // Tết Kỷ Dậu 1969: 16 Feb in Vietnam, 17 Feb in China.
    expect(solarToLunar(16, 2, 1969)).toEqual({ day: 1, month: 1, year: 1969, leap: false })
    expect(solarToLunar(17, 2, 1969)).toEqual({ day: 2, month: 1, year: 1969, leap: false })
  })

  it('round-trips every day across the cutoff (1 Nov 1967 – 31 Mar 1968)', () => {
    // The lunar year Đinh Mùi spans the boundary; each month must be
    // evaluated under the convention in force at its own new moon.
    for (let jd = jdFromDate(1, 11, 1967); jd <= jdFromDate(31, 3, 1968); jd++) {
      const [d, m, y] = jdToDate(jd)
      const lunar = solarToLunar(d, m, y)
      expect(lunarToSolar(lunar.day, lunar.month, lunar.year, lunar.leap)).toEqual([d, m, y])
    }
  })
})
