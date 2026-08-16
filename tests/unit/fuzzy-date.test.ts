import { describe, expect, it } from 'vitest'
import {
  describeFuzzyDate,
  describeRecordedDate,
  emptyFuzzyDate,
  fuzzyDateFromGramps,
  fuzzyDateToGramps,
  lifeEventFrom,
  lunarEntryState,
  lunarStatedDate,
  withCalendar,
  type FuzzyDateValue,
} from '@/lib/dates/fuzzy-date'

/** A solar-mode value with only the interesting parts spelled out. */
const solar = (parts: Partial<FuzzyDateValue>): FuzzyDateValue => ({
  ...emptyFuzzyDate,
  ...parts,
})

/** A lunar-mode value — day/month/year are LUNAR digits. */
const lunar = (parts: Partial<FuzzyDateValue>): FuzzyDateValue => ({
  ...emptyFuzzyDate,
  calendar: 'lunar',
  ...parts,
})

describe('fuzzyDateToGramps', () => {
  it('records a bare year with day-first zeros', () => {
    expect(fuzzyDateToGramps(solar({ year: '1952' }))).toEqual({
      _class: 'Date',
      calendar: 0,
      modifier: 0,
      quality: 0,
      dateval: [0, 0, 1952, false],
      sortval: expect.any(Number),
    })
  })

  it('puts the day FIRST in dateval', () => {
    const date = fuzzyDateToGramps(solar({ year: '1952', month: '3', day: '15' }))
    expect(date?.dateval).toEqual([15, 3, 1952, false])
  })

  it('drops a day that has no month to hang on', () => {
    const date = fuzzyDateToGramps(solar({ year: '1952', day: '15' }))
    expect(date?.dateval).toEqual([0, 0, 1952, false])
  })

  it('is nothing without a year', () => {
    expect(fuzzyDateToGramps(emptyFuzzyDate)).toBeUndefined()
    expect(fuzzyDateToGramps(solar({ year: '0', month: '3', day: '1' }))).toBeUndefined()
  })

  it('writes sortval as a Julian day number', () => {
    // 1 January 1970 is Julian day 2440588 — the classic anchor.
    const date = fuzzyDateToGramps(solar({ year: '1970', month: '1', day: '1' }))
    expect(date?.sortval).toBe(2440588)
  })

  it('carries the modifier through untouched', () => {
    expect(fuzzyDateToGramps(solar({ year: '1975', modifier: 1 }))?.modifier).toBe(1)
  })
})

describe('lunar entry', () => {
  it('converts a complete lunar date to the Gregorian record', () => {
    // 20/3 Ất Mão is 30 April 1975 — a date every Vietnamese calendar knows.
    const date = fuzzyDateToGramps(lunar({ year: '1975', month: '3', day: '20' }))
    expect(date?.dateval).toEqual([30, 4, 1975, false])
    expect(date?.calendar).toBe(0) // stored Gregorian, lunar is re-derived
  })

  it('converts 26/7 Ất Dậu to 2 September 1945', () => {
    const date = fuzzyDateToGramps(lunar({ year: '1945', month: '7', day: '26' }))
    expect(date?.dateval).toEqual([2, 9, 1945, false])
  })

  it('converts a leap (nhuận) month distinctly from the main month', () => {
    // Main tháng 6 Ất Tỵ starts 25 June 2025; its nhuận twin starts 25 July.
    const main = fuzzyDateToGramps(lunar({ year: '2025', month: '6', day: '1' }))
    const leap = fuzzyDateToGramps(lunar({ year: '2025', month: '6', day: '1', leap: true }))
    expect(main?.dateval).toEqual([25, 6, 2025, false])
    expect(leap?.dateval).toEqual([25, 7, 2025, false])
  })

  it('refuses an incomplete lunar date instead of half-converting', () => {
    expect(fuzzyDateToGramps(lunar({ year: '1975' }))).toBeUndefined()
    expect(fuzzyDateToGramps(lunar({ year: '1975', month: '3' }))).toBeUndefined()
    expect(lunarEntryState(lunar({ year: '1975', month: '3' }))).toEqual({ kind: 'incomplete' })
  })

  it('refuses day 30 of a 29-day month rather than rolling over', () => {
    // Tháng 1 Giáp Thìn (2024) has 29 days; the raw converter would silently
    // answer with 1/2 — the guard must catch it first.
    const state = lunarEntryState(lunar({ year: '2024', month: '1', day: '30' }))
    expect(state.kind).toBe('invalid')
    expect(fuzzyDateToGramps(lunar({ year: '2024', month: '1', day: '30' }))).toBeUndefined()
  })

  it('refuses a nhuận month in a year that does not have it', () => {
    const state = lunarEntryState(lunar({ year: '2025', month: '3', day: '1', leap: true }))
    expect(state.kind).toBe('invalid')
  })

  it('refuses years outside the reliable range', () => {
    const state = lunarEntryState(lunar({ year: '1500', month: '1', day: '1' }))
    expect(state.kind).toBe('invalid')
  })

  it('labels a valid entry with the can-chi year, in the app’s language', () => {
    const entry = lunar({ year: '1975', month: '3', day: '20' })
    expect(lunarEntryState(entry, 'en')).toMatchObject({ kind: 'ok', label: 'Lunar 20/3 Ất Mão' })
    expect(lunarEntryState(entry, 'vi')).toMatchObject({ kind: 'ok', label: '20/3 Ất Mão ÂL' })
  })

  it('explains a refusal in the app’s language, never mixing the two', () => {
    const tooLong = lunar({ year: '2024', month: '1', day: '30' })
    expect(lunarEntryState(tooLong, 'en')).toEqual({
      kind: 'invalid',
      reason: 'Month 1 Giáp Thìn has only 29 days.',
    })
    expect(lunarEntryState(tooLong, 'vi')).toEqual({
      kind: 'invalid',
      reason: 'Tháng 1 năm Giáp Thìn chỉ có 29 ngày.',
    })
  })
})

describe('withCalendar', () => {
  it('re-expresses a complete date across the toggle, both ways', () => {
    const asLunar = withCalendar(solar({ year: '1975', month: '4', day: '30' }), 'lunar')
    expect(asLunar).toMatchObject({
      calendar: 'lunar',
      day: '20',
      month: '3',
      year: '1975',
      leap: false,
    })
    expect(withCalendar(asLunar, 'solar')).toMatchObject({
      calendar: 'solar',
      day: '30',
      month: '4',
      year: '1975',
    })
  })

  it('keeps typed digits when the date is not yet complete', () => {
    const half = withCalendar(solar({ year: '1952', month: '3' }), 'lunar')
    expect(half).toMatchObject({ calendar: 'lunar', year: '1952', month: '3' })
  })

  it('survives a leap-month round trip', () => {
    const entry = lunar({ year: '2025', month: '6', day: '1', leap: true })
    const asSolar = withCalendar(entry, 'solar')
    expect(asSolar).toMatchObject({ day: '25', month: '7', year: '2025', leap: false })
    expect(withCalendar(asSolar, 'lunar')).toMatchObject({
      day: '1',
      month: '6',
      year: '2025',
      leap: true,
    })
  })
})

describe('describeFuzzyDate', () => {
  it('reads back as the sentence the record will mean', () => {
    expect(describeFuzzyDate(solar({ year: '1952', month: '3', modifier: 3 }))).toBe(
      'about March 1952'
    )
    expect(describeFuzzyDate(solar({ year: '1975', month: '4', day: '30' }))).toBe('30 April 1975')
  })

  it('describes a lunar entry by the solar date it will record', () => {
    expect(describeFuzzyDate(lunar({ year: '1975', month: '3', day: '20' }))).toBe('30 April 1975')
  })
})

describe('describeRecordedDate', () => {
  it('describes a plain date, a range, and nothing', () => {
    expect(
      describeRecordedDate({ modifier: 0, quality: 0, calendar: 0, dateval: [30, 4, 1975, false] })
    ).toBe('30 April 1975')
    expect(
      describeRecordedDate({ modifier: 4, dateval: [0, 0, 1950, false, 0, 0, 1955, false] })
    ).toBe('between 1950 and 1955')
    expect(describeRecordedDate(null)).toBe('')
  })
})

describe('fuzzyDateFromGramps', () => {
  it('treats a missing date as empty', () => {
    expect(fuzzyDateFromGramps(null)).toEqual({ kind: 'empty' })
    expect(fuzzyDateFromGramps(undefined)).toEqual({ kind: 'empty' })
    expect(fuzzyDateFromGramps({})).toEqual({ kind: 'empty' })
  })

  it('reads a plain recorded date back into the form shape, seeded solar', () => {
    expect(
      fuzzyDateFromGramps({
        _class: 'Date',
        calendar: 0,
        modifier: 3,
        quality: 0,
        dateval: [0, 3, 1952, false],
        sortval: 2434072,
      })
    ).toEqual({ kind: 'simple', value: solar({ year: '1952', month: '3', modifier: 3 }) })
  })

  it('refuses to flatten a range into a single date', () => {
    const result = fuzzyDateFromGramps({
      _class: 'Date',
      calendar: 0,
      modifier: 4,
      quality: 0,
      dateval: [0, 0, 1950, false, 0, 0, 1955, false],
      sortval: 0,
    })
    expect(result).toEqual({ kind: 'complex', display: 'between 1950 and 1955' })
  })

  it('describes a span as from–to', () => {
    const result = fuzzyDateFromGramps({
      modifier: 5,
      dateval: [0, 3, 1950, false, 0, 9, 1950, false],
    })
    expect(result).toEqual({ kind: 'complex', display: 'from March 1950 to September 1950' })
  })

  it('keeps non-Gregorian and estimated dates out of the editable path', () => {
    const base = { modifier: 0, quality: 0, calendar: 0, dateval: [0, 0, 1952, false] }
    expect(fuzzyDateFromGramps({ ...base, calendar: 2 }).kind).toBe('complex')
    expect(fuzzyDateFromGramps({ ...base, quality: 1 }).kind).toBe('complex')
    expect(fuzzyDateFromGramps({ ...base, dateval: [0, 0, 1952, true] }).kind).toBe('complex')
  })

  it('shows a text-only date as its text', () => {
    expect(
      fuzzyDateFromGramps({ modifier: 6, dateval: [0, 0, 0, false], text: 'Tết năm Thìn' })
    ).toEqual({ kind: 'complex', display: 'Tết năm Thìn' })
  })

  it('round-trips every shape the field can hold', () => {
    const shapes: FuzzyDateValue[] = [
      solar({ year: '1952' }),
      solar({ year: '1952', month: '3' }),
      solar({ year: '1952', month: '3', day: '15' }),
      solar({ year: '1975', month: '4', day: '30', modifier: 1 }),
      solar({ year: '1940', modifier: 3 }),
      solar({ year: '1918', month: '12', modifier: 2 }),
    ]
    for (const value of shapes) {
      expect(fuzzyDateFromGramps(fuzzyDateToGramps(value))).toEqual({ kind: 'simple', value })
    }
  })

  it('round-trips a lunar entry through the record and back via the toggle', () => {
    // Entered lunar, stored solar, re-read solar, flipped back — same day.
    const entry = lunar({ year: '1945', month: '7', day: '26' })
    const read = fuzzyDateFromGramps(fuzzyDateToGramps(entry))
    expect(read).toEqual({
      kind: 'simple',
      value: solar({ year: '1945', month: '9', day: '2' }),
    })
    if (read.kind === 'simple') {
      expect(withCalendar(read.value, 'lunar')).toEqual(entry)
    }
  })
})

describe('lunarStatedDate', () => {
  it('surfaces the exact digits of a valid lunar entry', () => {
    expect(lunarStatedDate(lunar({ year: '1975', month: '3', day: '20' }))).toEqual({
      day: 20,
      month: 3,
      year: 1975,
      leap: false,
    })
    expect(lunarStatedDate(lunar({ year: '2025', month: '6', day: '1', leap: true }))).toEqual({
      day: 1,
      month: 6,
      year: 2025,
      leap: true,
    })
  })

  it('is not gated by the modifier — "about 20/3 ÂL" still states 20/3', () => {
    expect(
      lunarStatedDate(lunar({ year: '1975', month: '3', day: '20', modifier: 3 }))
    ).toEqual({ day: 20, month: 3, year: 1975, leap: false })
  })

  it('is null for solar mode and for entries that cannot convert', () => {
    expect(lunarStatedDate(solar({ year: '1975', month: '4', day: '30' }))).toBeNull()
    expect(lunarStatedDate(lunar({ year: '1975', month: '3' }))).toBeNull() // incomplete
    expect(lunarStatedDate(lunar({ year: '2024', month: '1', day: '30' }))).toBeNull() // invalid
  })
})

describe('lifeEventFrom', () => {
  it('is nothing when the user typed nothing', () => {
    expect(lifeEventFrom(emptyFuzzyDate)).toBeUndefined()
  })

  it('folds date and place into the creation shape', () => {
    const place = { kind: 'existing' as const, handle: 'p1', label: 'Hội An' }
    const event = lifeEventFrom(solar({ year: '1952' }), place)
    expect(event?.place).toBe(place)
    expect(event?.date?.dateval).toEqual([0, 0, 1952, false])
  })

  it('accepts a place with no date — a birthplace is worth recording alone', () => {
    const event = lifeEventFrom(emptyFuzzyDate, { kind: 'new', name: 'Làng Sen' })
    expect(event).toEqual({ place: { kind: 'new', name: 'Làng Sen' } })
  })

  it('carries the stated lunar digits for a lunar entry, and only then', () => {
    const fromLunar = lifeEventFrom(lunar({ year: '1975', month: '3', day: '20' }))
    expect(fromLunar?.date?.dateval).toEqual([30, 4, 1975, false])
    expect(fromLunar?.lunar).toEqual({ day: 20, month: 3, year: 1975, leap: false })

    const fromSolar = lifeEventFrom(solar({ year: '1975', month: '4', day: '30' }))
    expect(fromSolar?.lunar).toBeUndefined()
  })
})
