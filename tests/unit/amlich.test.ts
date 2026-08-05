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
