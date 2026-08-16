import { describe, expect, it } from 'vitest'
import { LUNAR_ATTRIBUTE_TYPE } from '@/lib/dates/lunar-attribute'
import {
  REMEMBRANCE_ATTRIBUTE_TYPE,
  observanceAttribute,
  observanceOf,
  upsertObservanceAttribute,
} from '@/lib/dates/remembrance'

const solarAttr = { _class: 'Attribute', type: REMEMBRANCE_ATTRIBUTE_TYPE, value: 'solar' }
const lunarDateAttr = { _class: 'Attribute', type: LUNAR_ATTRIBUTE_TYPE, value: '20/3/1975' }
const foreign = { _class: 'Attribute', type: 'Priority', value: '1' }

describe('observanceOf', () => {
  it('defaults to lunar on absent, empty, or foreign-only lists', () => {
    expect(observanceOf(undefined)).toBe('lunar')
    expect(observanceOf([])).toBe('lunar')
    expect(observanceOf('not a list')).toBe('lunar')
    expect(observanceOf([foreign, lunarDateAttr])).toBe('lunar')
  })

  it('reads a stored solar choice', () => {
    expect(observanceOf([foreign, solarAttr])).toBe('solar')
  })

  it('tolerates a wrapped AttributeType, as the desktop app writes it', () => {
    expect(
      observanceOf([
        {
          _class: 'Attribute',
          type: { _class: 'AttributeType', string: REMEMBRANCE_ATTRIBUTE_TYPE },
          value: 'solar',
        },
      ])
    ).toBe('solar')
  })

  it('treats a garbled value as lunar — a typo must not move a giỗ', () => {
    for (const value of ['Solar', ' solar', 'gregorian', '', 1, null, undefined]) {
      expect(observanceOf([{ _class: 'Attribute', type: REMEMBRANCE_ATTRIBUTE_TYPE, value }])).toBe(
        'lunar'
      )
    }
  })
})

describe('upsertObservanceAttribute', () => {
  it('sets on an empty or missing list', () => {
    expect(upsertObservanceAttribute(undefined, 'solar')).toEqual([observanceAttribute()])
  })

  it('replaces an existing choice, keeping every other attribute', () => {
    const garbled = { _class: 'Attribute', type: REMEMBRANCE_ATTRIBUTE_TYPE, value: 'gregorian' }
    expect(upsertObservanceAttribute([foreign, lunarDateAttr, garbled], 'solar')).toEqual([
      foreign,
      lunarDateAttr,
      observanceAttribute(),
    ])
  })

  it('removes on lunar — the default is absence, not a stored value', () => {
    expect(upsertObservanceAttribute([foreign, solarAttr, lunarDateAttr], 'lunar')).toEqual([
      foreign,
      lunarDateAttr,
    ])
    expect(upsertObservanceAttribute(undefined, 'lunar')).toEqual([])
  })
})
