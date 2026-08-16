import { describe, expect, it } from 'vitest'
import { vitalEventHandle, withVitalEventRef, withEditedEvent } from '@/lib/people/edit-events'

const PERSON = {
  handle: 'p1',
  gender: 1,
  event_ref_list: [
    { _class: 'EventRef', ref: 'e-grad' },
    { _class: 'EventRef', ref: 'e-birth' },
  ],
  birth_ref_index: 1,
  death_ref_index: -1, // how Gramps writes "none recorded"
  family_list: ['f1'],
}

describe('vitalEventHandle', () => {
  it('follows the index into event_ref_list', () => {
    expect(vitalEventHandle(PERSON, 'birth')).toBe('e-birth')
  })

  it('reads an absent death as null', () => {
    expect(vitalEventHandle(PERSON, 'death')).toBeNull()
  })

  it('treats -1 the way Gramps means it: none recorded', () => {
    expect(vitalEventHandle({ ...PERSON, birth_ref_index: -1 }, 'birth')).toBeNull()
  })

  it('distrusts an index past the end of the list', () => {
    expect(vitalEventHandle({ ...PERSON, birth_ref_index: 9 }, 'birth')).toBeNull()
  })

  it('survives a person with no events at all', () => {
    expect(vitalEventHandle({}, 'birth')).toBeNull()
    expect(vitalEventHandle(null, 'death')).toBeNull()
  })
})

describe('withVitalEventRef', () => {
  it('APPENDS the new ref so every existing index stays valid', () => {
    const next = withVitalEventRef(PERSON, 'death', 'e-death')
    expect(next.event_ref_list).toHaveLength(3)
    expect(next.event_ref_list?.[2]).toEqual({ _class: 'EventRef', ref: 'e-death' })
    expect(next.death_ref_index).toBe(2)
    // the birth index still points at the birth
    expect(next.birth_ref_index).toBe(1)
    expect(vitalEventHandle(next, 'birth')).toBe('e-birth')
  })

  it('starts the list for a person with no events yet', () => {
    const next = withVitalEventRef(
      { event_ref_list: undefined, birth_ref_index: -1 },
      'birth',
      'e-new'
    )
    expect(next.event_ref_list).toEqual([{ _class: 'EventRef', ref: 'e-new' }])
    expect(next.birth_ref_index).toBe(0)
  })

  it('changes nothing else on the person', () => {
    const next = withVitalEventRef(PERSON, 'death', 'e-death')
    expect(next.family_list).toEqual(PERSON.family_list)
    expect(next.handle).toBe('p1')
  })
})

describe('withEditedEvent', () => {
  // attribute_list declared (absent) so reading it off results type-checks.
  const EVENT: Record<string, unknown> & {
    date: { _class: string; dateval: unknown[] }
    place: string
  } = {
    _class: 'Event',
    handle: 'e-birth',
    type: 'Birth',
    date: { _class: 'Date', dateval: [0, 0, 1950, false] },
    place: 'old-place',
    description: 'from the family bible',
    citation_list: ['c1'],
  }

  const NEW_DATE = {
    _class: 'Date' as const,
    calendar: 0,
    modifier: 0,
    quality: 0,
    dateval: [0, 0, 1952, false],
    sortval: 2434012,
  }

  it('rewrites date and place, and NOTHING else survives edited', () => {
    const next = withEditedEvent(EVENT, { date: NEW_DATE, place: 'new-place' })
    expect(next.date).toBe(NEW_DATE)
    expect(next.place).toBe('new-place')
    expect(next.description).toBe('from the family bible')
    expect(next.citation_list).toEqual(['c1'])
    expect(next.type).toBe('Birth')
  })

  it('null clears; undefined keeps', () => {
    const cleared = withEditedEvent(EVENT, { date: null })
    expect('date' in cleared).toBe(false)
    expect(cleared.place).toBe('old-place')

    const untouched = withEditedEvent(EVENT, {})
    expect(untouched.date).toEqual(EVENT.date)
    expect(untouched.place).toBe('old-place')

    const placeGone = withEditedEvent(EVENT, { place: null })
    expect('place' in placeGone).toBe(false)
  })

  it('does not mutate the original event', () => {
    withEditedEvent(EVENT, { date: null, place: 'elsewhere' })
    expect(EVENT.date.dateval).toEqual([0, 0, 1950, false])
    expect(EVENT.place).toBe('old-place')
  })

  describe('the stated lunar attribute', () => {
    const STATED = { day: 20, month: 3, year: 1975, leap: false }
    const ATTR = { _class: 'Attribute', type: 'Lunar date', value: '20/3/1975' }
    const FOREIGN = { _class: 'Attribute', type: 'Priority', value: '1' }

    it('sets and replaces, keeping foreign attributes', () => {
      const set = withEditedEvent(EVENT, { lunar: STATED })
      expect(set.attribute_list).toEqual([ATTR])

      const replaced = withEditedEvent(
        { ...EVENT, attribute_list: [FOREIGN, { ...ATTR, value: '19/3/1975' }] },
        { lunar: STATED }
      )
      expect(replaced.attribute_list).toEqual([FOREIGN, ATTR])
    })

    it('null removes; an emptied list drops the key entirely', () => {
      const kept = withEditedEvent(
        { ...EVENT, attribute_list: [FOREIGN, ATTR] },
        { lunar: null }
      )
      expect(kept.attribute_list).toEqual([FOREIGN])

      const emptied = withEditedEvent({ ...EVENT, attribute_list: [ATTR] }, { lunar: null })
      expect('attribute_list' in emptied).toBe(false)
    })

    it('undefined leaves the stored statement alone', () => {
      const untouched = withEditedEvent(
        { ...EVENT, attribute_list: [ATTR] },
        { place: 'new-place' }
      )
      expect(untouched.attribute_list).toEqual([ATTR])
    })
  })

  describe('the observance attribute', () => {
    const STATED = { day: 20, month: 3, year: 1975, leap: false }
    const LUNAR_ATTR = { _class: 'Attribute', type: 'Lunar date', value: '20/3/1975' }
    const SOLAR_ATTR = { _class: 'Attribute', type: 'Remembrance calendar', value: 'solar' }
    const FOREIGN = { _class: 'Attribute', type: 'Priority', value: '1' }

    it('solar sets, keeping foreign attributes', () => {
      const set = withEditedEvent(
        { ...EVENT, attribute_list: [FOREIGN, LUNAR_ATTR] },
        { observance: 'solar' }
      )
      expect(set.attribute_list).toEqual([FOREIGN, LUNAR_ATTR, SOLAR_ATTR])
    })

    it('lunar removes; an emptied list drops the key entirely', () => {
      const kept = withEditedEvent(
        { ...EVENT, attribute_list: [FOREIGN, SOLAR_ATTR] },
        { observance: 'lunar' }
      )
      expect(kept.attribute_list).toEqual([FOREIGN])

      const emptied = withEditedEvent(
        { ...EVENT, attribute_list: [SOLAR_ATTR] },
        { observance: 'lunar' }
      )
      expect('attribute_list' in emptied).toBe(false)
    })

    it('undefined leaves the stored choice alone', () => {
      const untouched = withEditedEvent(
        { ...EVENT, attribute_list: [SOLAR_ATTR] },
        { place: 'new-place' }
      )
      expect(untouched.attribute_list).toEqual([SOLAR_ATTR])
    })

    it('composes with a lunar edit on the same call', () => {
      const both = withEditedEvent({ ...EVENT, attribute_list: [FOREIGN] }, {
        lunar: STATED,
        observance: 'solar',
      })
      expect(both.attribute_list).toEqual([FOREIGN, LUNAR_ATTR, SOLAR_ATTR])

      const cleared = withEditedEvent(
        { ...EVENT, attribute_list: [FOREIGN, LUNAR_ATTR, SOLAR_ATTR] },
        { lunar: null, observance: 'lunar' }
      )
      expect(cleared.attribute_list).toEqual([FOREIGN])
    })
  })
})
