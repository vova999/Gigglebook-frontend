import { describe, expect, it } from 'vitest'
import {
  calendarFullName,
  calendarName,
  inLunarRange,
  leapMonthOf,
  lunarDateLabel,
  lunarEcho,
  lunarEchoOf,
  lunarLabel,
  lunarMonthLabel,
  lunarReasons,
  lunarYearName,
} from '@/lib/dates/lunar'

describe('lunarYearName', () => {
  it('names known can-chi years', () => {
    expect(lunarYearName(1984)).toBe('Giáp Tý') // start of a sexagenary round
    expect(lunarYearName(2024)).toBe('Giáp Thìn')
    expect(lunarYearName(1975)).toBe('Ất Mão')
    expect(lunarYearName(1945)).toBe('Ất Dậu')
    expect(lunarYearName(2025)).toBe('Ất Tỵ')
  })

  it('repeats on the 60-year cycle', () => {
    expect(lunarYearName(1924)).toBe(lunarYearName(1984))
    expect(lunarYearName(1900)).toBe('Canh Tý')
  })
})

describe('calendar names', () => {
  it('never shows a Vietnamese abbreviation in the English UI', () => {
    expect(calendarName('solar', 'en')).toBe('Solar')
    expect(calendarName('lunar', 'en')).toBe('Lunar')
  })

  it('uses the abbreviations Vietnamese readers actually know', () => {
    expect(calendarName('solar', 'vi')).toBe('DL')
    expect(calendarName('lunar', 'vi')).toBe('ÂL')
  })

  it('names the calendar in full for a tooltip', () => {
    expect(calendarFullName('lunar', 'en')).toBe('Lunar calendar (âm lịch)')
    expect(calendarFullName('lunar', 'vi')).toBe('Âm lịch')
  })
})

describe('lunarMonthLabel', () => {
  it('numbers lunar months, marking the leap repeat, per language', () => {
    expect(lunarMonthLabel(3, false, 'en')).toBe('Month 3')
    expect(lunarMonthLabel(6, true, 'en')).toBe('Month 6 (leap)')
    expect(lunarMonthLabel(3, false, 'vi')).toBe('Tháng 3')
    expect(lunarMonthLabel(6, true, 'vi')).toBe('Tháng 6 nhuận')
  })
})

describe('lunarLabel', () => {
  it('marks the calendar the way each language writes it', () => {
    const date = { day: 20, month: 3, year: 1975, leap: false }
    expect(lunarLabel(date, 'en')).toBe('Lunar 20/3 Ất Mão')
    expect(lunarLabel(date, 'vi')).toBe('20/3 Ất Mão ÂL')
  })

  it('marks a leap month in both languages', () => {
    const date = { day: 1, month: 6, year: 2025, leap: true }
    expect(lunarLabel(date, 'en')).toBe('Lunar 1/6 (leap) Ất Tỵ')
    expect(lunarLabel(date, 'vi')).toBe('1/6 nhuận Ất Tỵ ÂL')
  })

  it('keeps the can-chi year name untranslated — it is a proper name', () => {
    for (const locale of ['en', 'vi'] as const) {
      expect(lunarLabel({ day: 1, month: 1, year: 2024, leap: false }, locale)).toContain(
        'Giáp Thìn'
      )
    }
  })
})

describe('lunarDateLabel', () => {
  it('drops the year for the compact giỗ chips', () => {
    const date = { day: 12, month: 8, year: 2024, leap: false }
    expect(lunarDateLabel(date, 'en')).toBe('Lunar 12/8')
    expect(lunarDateLabel(date, 'vi')).toBe('12/8 ÂL')
  })
})

describe('lunarReasons', () => {
  it('explains a refusal in the language the app is speaking', () => {
    expect(lunarReasons('en').shortMonth('Month 1', 'Giáp Thìn')).toBe(
      'Month 1 Giáp Thìn has only 29 days.'
    )
    expect(lunarReasons('vi').shortMonth('Tháng 1', 'Giáp Thìn')).toBe(
      'Tháng 1 năm Giáp Thìn chỉ có 29 ngày.'
    )
  })

  it('has no English left in the Vietnamese table, and vice versa', () => {
    const en = lunarReasons('en')
    const vi = lunarReasons('vi')
    expect(en.range()).not.toMatch(/âm lịch|nhuận|Tháng/)
    expect(vi.range()).not.toMatch(/[Ll]unar|[Mm]onth|year/)
  })
})

describe('lunarEchoOf', () => {
  it('echoes a full solar date in lunar', () => {
    expect(lunarEchoOf(1975, 4, 30, 'en')).toBe('Lunar 20/3 Ất Mão')
    expect(lunarEchoOf(1945, 9, 2, 'en')).toBe('Lunar 26/7 Ất Dậu')
    expect(lunarEchoOf(1975, 4, 30, 'vi')).toBe('20/3 Ất Mão ÂL')
  })

  it('stays silent on partial dates — no guessed lunar readings', () => {
    expect(lunarEchoOf(1975, 4, 0, 'en')).toBeNull()
    expect(lunarEchoOf(1975, 0, 0, 'en')).toBeNull()
    expect(lunarEchoOf(0, 0, 0, 'en')).toBeNull()
  })

  it('stays silent outside the reliable range', () => {
    expect(lunarEchoOf(1500, 4, 30, 'en')).toBeNull()
  })
})

describe('lunarEcho', () => {
  it('reads a raw Gramps date object', () => {
    expect(lunarEcho({ dateval: [30, 4, 1975, false] }, 'en')).toBe('Lunar 20/3 Ất Mão')
  })

  it('reads a profile-formatted string', () => {
    expect(lunarEcho('1975-04-30', 'en')).toBe('Lunar 20/3 Ất Mão')
    expect(lunarEcho('30 April 1975', 'en')).toBe('Lunar 20/3 Ất Mão')
  })

  it('is null for a bare year or nothing', () => {
    expect(lunarEcho('1975', 'en')).toBeNull()
    expect(lunarEcho(undefined, 'en')).toBeNull()
  })
})

describe('leapMonthOf', () => {
  it('finds the nhuận month of 13-month years', () => {
    expect(leapMonthOf(2025)).toBe(6)
    expect(leapMonthOf(2023)).toBe(2)
  })

  it('is null for common years and out of range', () => {
    expect(leapMonthOf(2024)).toBeNull()
    expect(leapMonthOf(1500)).toBeNull()
  })
})

describe('inLunarRange', () => {
  it('bounds the trusted span of the amlich engine', () => {
    expect(inLunarRange(1800)).toBe(true)
    expect(inLunarRange(2199)).toBe(true)
    expect(inLunarRange(1799)).toBe(false)
    expect(inLunarRange(2200)).toBe(false)
  })
})
