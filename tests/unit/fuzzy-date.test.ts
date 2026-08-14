import { describe, expect, it } from 'vitest'
import {
  describeFuzzyDate,
  emptyFuzzyDate,
  fuzzyDateFromGramps,
  fuzzyDateToGramps,
  lifeEventFrom,
  type FuzzyDateValue,
} from '@/lib/dates/fuzzy-date'

describe('fuzzyDateToGramps', () => {
  it('records a bare year with day-first zeros', () => {
    expect(fuzzyDateToGramps({ year: '1952', month: '', day: '', modifier: 0 })).toEqual({
      _class: 'Date',
      calendar: 0,
      modifier: 0,
      quality: 0,
      dateval: [0, 0, 1952, false],
      sortval: expect.any(Number),
    })
  })

  it('puts the day FIRST in dateval', () => {
    const date = fuzzyDateToGramps({ year: '1952', month: '3', day: '15', modifier: 0 })
    expect(date?.dateval).toEqual([15, 3, 1952, false])
  })

  it('drops a day that has no month to hang on', () => {
    const date = fuzzyDateToGramps({ year: '1952', month: '', day: '15', modifier: 0 })
    expect(date?.dateval).toEqual([0, 0, 1952, false])
  })

  it('is nothing without a year', () => {
    expect(fuzzyDateToGramps(emptyFuzzyDate)).toBeUndefined()
    expect(fuzzyDateToGramps({ year: '0', month: '3', day: '1', modifier: 0 })).toBeUndefined()
  })

  it('writes sortval as a Julian day number', () => {
    // 1 January 1970 is Julian day 2440588 — the classic anchor.
    const date = fuzzyDateToGramps({ year: '1970', month: '1', day: '1', modifier: 0 })
    expect(date?.sortval).toBe(2440588)
  })

  it('carries the modifier through untouched', () => {
    expect(fuzzyDateToGramps({ year: '1975', month: '', day: '', modifier: 1 })?.modifier).toBe(1)
  })
})

describe('describeFuzzyDate', () => {
  it('reads back as the sentence the record will mean', () => {
    expect(describeFuzzyDate({ year: '1952', month: '3', day: '', modifier: 3 })).toBe(
      'about March 1952'
    )
    expect(describeFuzzyDate({ year: '1975', month: '4', day: '30', modifier: 0 })).toBe(
      '30 April 1975'
    )
  })
})

describe('fuzzyDateFromGramps', () => {
  it('treats a missing date as empty', () => {
    expect(fuzzyDateFromGramps(null)).toEqual({ kind: 'empty' })
    expect(fuzzyDateFromGramps(undefined)).toEqual({ kind: 'empty' })
    expect(fuzzyDateFromGramps({})).toEqual({ kind: 'empty' })
  })

  it('reads a plain recorded date back into the form shape', () => {
    expect(
      fuzzyDateFromGramps({
        _class: 'Date',
        calendar: 0,
        modifier: 3,
        quality: 0,
        dateval: [0, 3, 1952, false],
        sortval: 2434072,
      })
    ).toEqual({ kind: 'simple', value: { year: '1952', month: '3', day: '', modifier: 3 } })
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
      { year: '1952', month: '', day: '', modifier: 0 },
      { year: '1952', month: '3', day: '', modifier: 0 },
      { year: '1952', month: '3', day: '15', modifier: 0 },
      { year: '1975', month: '4', day: '30', modifier: 1 },
      { year: '1940', month: '', day: '', modifier: 3 },
      { year: '1918', month: '12', day: '', modifier: 2 },
    ]
    for (const value of shapes) {
      expect(fuzzyDateFromGramps(fuzzyDateToGramps(value))).toEqual({ kind: 'simple', value })
    }
  })
})

describe('lifeEventFrom', () => {
  it('is nothing when the user typed nothing', () => {
    expect(lifeEventFrom(emptyFuzzyDate)).toBeUndefined()
  })

  it('folds date and place into the creation shape', () => {
    const place = { kind: 'existing' as const, handle: 'p1', label: 'Hội An' }
    const event = lifeEventFrom({ year: '1952', month: '', day: '', modifier: 0 }, place)
    expect(event?.place).toBe(place)
    expect(event?.date?.dateval).toEqual([0, 0, 1952, false])
  })

  it('accepts a place with no date — a birthplace is worth recording alone', () => {
    const event = lifeEventFrom(emptyFuzzyDate, { kind: 'new', name: 'Làng Sen' })
    expect(event).toEqual({ place: { kind: 'new', name: 'Làng Sen' } })
  })
})
