import { describe, expect, it } from 'vitest'
import {
  LUNAR_ATTRIBUTE_TYPE,
  encodeLunarDate,
  eventDateSeed,
  lunarDateAttribute,
  lunarMatchesDate,
  lunarReadingOf,
  parseLunarDate,
  statedLunarOf,
  upsertLunarAttribute,
} from '@/lib/dates/lunar-attribute'

const L = (day: number, month: number, year: number, leap = false) => ({ day, month, year, leap })

/** An event as the API serves it, with a stated lunar attribute. */
const eventWith = (value: string, dateval: (number | boolean)[]) => ({
  date: { _class: 'Date', calendar: 0, modifier: 0, quality: 0, dateval, sortval: 0 },
  attribute_list: [{ _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value }],
})

describe('encode / parse', () => {
  it('round-trips plain and nhuận dates', () => {
    expect(encodeLunarDate(L(20, 3, 1975))).toBe('20/3/1975')
    expect(encodeLunarDate(L(1, 6, 2025, true))).toBe('1/6n/2025')
    expect(parseLunarDate('20/3/1975')).toEqual(L(20, 3, 1975))
    expect(parseLunarDate('1/6n/2025')).toEqual(L(1, 6, 2025, true))
  })

  it('is strict: anything but its own output is null', () => {
    for (const garbage of [
      '',
      '20/3',
      '31/3/1975', // no lunar day 31
      '0/3/1975',
      '20/13/1975',
      '20/3/175', // three-digit year
      '20/3/1700', // outside the reliable range
      ' 20/3/1975', // stray whitespace
      'abc',
      42,
      null,
      undefined,
      { day: 20 },
    ]) {
      expect(parseLunarDate(garbage)).toBeNull()
    }
  })
})

describe('statedLunarOf', () => {
  it('finds the stated date among other attributes', () => {
    expect(
      statedLunarOf([
        { _class: 'Attribute', type: 'Priority', value: '1' },
        { _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value: '15/8/2024' },
      ])
    ).toEqual(L(15, 8, 2024))
  })

  it('tolerates a wrapped AttributeType, as the desktop app writes it', () => {
    expect(
      statedLunarOf([
        {
          _class: 'Attribute',
          type: { _class: 'AttributeType', string: LUNAR_ATTRIBUTE_TYPE },
          value: '15/8/2024',
        },
      ])
    ).toEqual(L(15, 8, 2024))
  })

  it('is null on absent lists and unparseable values', () => {
    expect(statedLunarOf(undefined)).toBeNull()
    expect(statedLunarOf([])).toBeNull()
    expect(statedLunarOf('not a list')).toBeNull()
    expect(
      statedLunarOf([{ _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value: 'garbage' }])
    ).toBeNull()
  })
})

describe('upsertLunarAttribute', () => {
  const foreign = { _class: 'Attribute', type: 'Priority', value: '1' }

  it('sets on an empty or missing list', () => {
    expect(upsertLunarAttribute(undefined, L(20, 3, 1975))).toEqual([
      lunarDateAttribute(L(20, 3, 1975)),
    ])
  })

  it('replaces an existing stated date, keeping foreign attributes', () => {
    const list = [foreign, lunarDateAttribute(L(20, 3, 1975))]
    expect(upsertLunarAttribute(list, L(19, 3, 1975))).toEqual([
      foreign,
      lunarDateAttribute(L(19, 3, 1975)),
    ])
  })

  it('removes on null, keeping foreign attributes', () => {
    const list = [foreign, lunarDateAttribute(L(20, 3, 1975))]
    expect(upsertLunarAttribute(list, null)).toEqual([foreign])
    expect(upsertLunarAttribute(undefined, null)).toEqual([])
  })
})

describe('lunarMatchesDate', () => {
  it('accepts the exact solar day the stated date converts to', () => {
    expect(lunarMatchesDate(L(20, 3, 1975), { dateval: [30, 4, 1975, false] })).toBe(true)
    expect(lunarMatchesDate(L(20, 3, 1975), { dateval: [29, 4, 1975, false] })).toBe(false)
  })

  it('is false against partial or absent solar dates', () => {
    expect(lunarMatchesDate(L(20, 3, 1975), { dateval: [0, 0, 1975, false] })).toBe(false)
    expect(lunarMatchesDate(L(20, 3, 1975), undefined)).toBe(false)
  })
})

describe('lunarReadingOf', () => {
  it('prefers the stated date and flags agreement', () => {
    const reading = lunarReadingOf(eventWith('20/3/1975', [30, 4, 1975, false]))
    expect(reading).toEqual({ lunar: L(20, 3, 1975), stated: true, mismatch: false })
  })

  it('flags a stated date that no longer matches the solar record', () => {
    const reading = lunarReadingOf(eventWith('19/3/1975', [30, 4, 1975, false]))
    expect(reading).toEqual({ lunar: L(19, 3, 1975), stated: true, mismatch: true })
  })

  it('derives when nothing is stated', () => {
    const reading = lunarReadingOf({ date: { dateval: [30, 4, 1975, false] } })
    expect(reading).toEqual({ lunar: L(20, 3, 1975), stated: false, mismatch: false })
  })

  it('is null on a partial date with nothing stated', () => {
    expect(lunarReadingOf({ date: { dateval: [0, 0, 1975, false] } })).toBeNull()
    expect(lunarReadingOf({})).toBeNull()
  })

  it('derives non-Gregorian records from sortval, never their raw digits', () => {
    // 24 April 1827 JULIAN (calendar 1, dual-dated year) = 6 May 1827
    // Gregorian = lunar 11/4 Đinh Hợi. Feeding the Julian digits to the
    // engine used to answer a fabricated 29/3.
    const julian = {
      date: { calendar: 1, dateval: [24, 4, 1827, true], sortval: 2388483 },
    }
    expect(lunarReadingOf(julian)).toEqual({
      lunar: L(11, 4, 1827),
      stated: false,
      mismatch: false,
    })
    // Without a usable sortval there is no honest reading at all.
    expect(lunarReadingOf({ date: { calendar: 1, dateval: [24, 4, 1827, true] } })).toBeNull()
  })
})

describe('eventDateSeed', () => {
  it('seeds lunar mode with the stated digits when they still match', () => {
    const seed = eventDateSeed(eventWith('20/3/1975', [30, 4, 1975, false]))
    expect(seed.conflict).toBeNull()
    expect(seed.from).toEqual({
      kind: 'simple',
      value: {
        year: '1975',
        month: '3',
        day: '20',
        modifier: 0,
        calendar: 'lunar',
        leap: false,
      },
    })
  })

  it('keeps the nhuận flag through the seed', () => {
    const seed = eventDateSeed(eventWith('1/6n/2025', [25, 7, 2025, false]))
    expect(seed.from).toMatchObject({
      kind: 'simple',
      value: { calendar: 'lunar', day: '1', month: '6', year: '2025', leap: true },
    })
  })

  it('falls back to solar and reports the conflict on drift', () => {
    const seed = eventDateSeed(eventWith('19/3/1975', [30, 4, 1975, false]))
    expect(seed.conflict).toEqual(L(19, 3, 1975))
    expect(seed.from).toMatchObject({
      kind: 'simple',
      value: { calendar: 'solar', day: '30', month: '4', year: '1975' },
    })
  })

  it('seeds plain solar when nothing is stated', () => {
    const seed = eventDateSeed({ date: { dateval: [30, 4, 1975, false] } })
    expect(seed.conflict).toBeNull()
    expect(seed.from).toMatchObject({ kind: 'simple', value: { calendar: 'solar' } })
  })

  it('passes complex dates through untouched, even with a statement', () => {
    const seed = eventDateSeed({
      date: { modifier: 4, dateval: [0, 0, 1950, false, 0, 0, 1955, false] },
      attribute_list: [{ _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value: '20/3/1975' }],
    })
    expect(seed.from.kind).toBe('complex')
    expect(seed.conflict).toBeNull()
  })
})
