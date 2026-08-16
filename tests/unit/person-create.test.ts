import { describe, expect, it } from 'vitest'
import { buildPersonObjects } from '@/lib/api/person-create'

type Row = Record<string, unknown>

/** Deterministic handles so assertions can name rows. */
const counter = () => {
  let n = 0
  return () => `h${++n}`
}

/** The person is always the first row of the transaction. */
const personOf = (objects: Row[]): Row => {
  const person = objects[0]
  if (!person || person._class !== 'Person') throw new Error('no person row')
  return person
}

const rowsOf = (objects: Row[], cls: string): Row[] => objects.filter((o) => o._class === cls)

const rowOf = (objects: Row[], cls: string): Row => {
  const row = rowsOf(objects, cls)[0]
  if (!row) throw new Error(`no ${cls} row`)
  return row
}

const DATE_1952 = {
  _class: 'Date' as const,
  calendar: 0,
  modifier: 0,
  quality: 0,
  dateval: [0, 0, 1952, false],
  sortval: 2434012,
}

describe('buildPersonObjects', () => {
  it('builds just a person when no details are given', () => {
    const objects = buildPersonObjects({ given: 'Tú', surname: 'Nguyễn', gender: 1 }, counter())
    expect(objects).toHaveLength(1)
    const person = personOf(objects)
    expect(person.event_ref_list).toBeUndefined()
    expect(person.birth_ref_index).toBeUndefined()
    expect(person.note_list).toBeUndefined()
  })

  it('makes ONE place row when birth and death name the same new place', () => {
    const objects = buildPersonObjects(
      {
        given: 'Sinh',
        surname: 'Nguyễn',
        gender: 1,
        birth: { place: { kind: 'new', name: 'Làng Sen' } },
        death: { place: { kind: 'new', name: 'làng sen' } }, // case must not split it
      },
      counter()
    )
    const places = rowsOf(objects, 'Place')
    expect(places).toHaveLength(1)
    const events = rowsOf(objects, 'Event')
    expect(events).toHaveLength(2)
    for (const event of events) {
      expect(event.place).toBe(rowOf(objects, 'Place').handle)
    }
  })

  it('points death_ref_index at slot 0 when only a death is given', () => {
    const objects = buildPersonObjects(
      { given: 'Mai', surname: 'Trần', gender: 0, death: { date: DATE_1952 } },
      counter()
    )
    const person = personOf(objects)
    expect(person.birth_ref_index).toBeUndefined()
    expect(person.death_ref_index).toBe(0)
    expect(person.event_ref_list).toHaveLength(1)
  })

  it('keeps the stated lunar date on the event as an attribute', () => {
    const objects = buildPersonObjects(
      {
        given: 'Mai',
        surname: 'Trần',
        gender: 0,
        death: {
          date: { ...DATE_1952, dateval: [30, 4, 1975, false] },
          lunar: { day: 20, month: 3, year: 1975, leap: false },
        },
      },
      counter()
    )
    expect(rowOf(objects, 'Event').attribute_list).toEqual([
      { _class: 'Attribute', type: 'Lunar date', value: '20/3/1975' },
    ])
  })

  it('emits no attribute for a solar entry', () => {
    const objects = buildPersonObjects(
      { given: 'Mai', surname: 'Trần', gender: 0, death: { date: DATE_1952 } },
      counter()
    )
    expect(rowOf(objects, 'Event').attribute_list).toBeUndefined()
  })

  it('indexes birth then death when both exist', () => {
    const objects = buildPersonObjects(
      {
        given: 'Mai',
        surname: 'Trần',
        gender: 0,
        birth: { date: DATE_1952 },
        death: { date: { ...DATE_1952, dateval: [0, 0, 2010, false] } },
      },
      counter()
    )
    expect(personOf(objects).birth_ref_index).toBe(0)
    expect(personOf(objects).death_ref_index).toBe(1)
  })

  it('attaches a first note and lists it on the person', () => {
    const objects = buildPersonObjects(
      { given: 'Tú', surname: 'Nguyễn', gender: 1, note: ' Ran the market stall. ' },
      counter()
    )
    const note = rowOf(objects, 'Note')
    expect(note.text).toEqual({ _class: 'StyledText', string: 'Ran the market stall.' })
    expect(note.type).toBe('Person Note')
    expect(personOf(objects).note_list).toEqual([note.handle])
  })

  it('marks person, events and note private together', () => {
    const objects = buildPersonObjects(
      {
        given: 'Tú',
        surname: 'Nguyễn',
        gender: 1,
        privateRecord: true,
        birth: { date: DATE_1952 },
        note: 'quiet',
      },
      counter()
    )
    expect(personOf(objects).private).toBe(true)
    expect(rowOf(objects, 'Event').private).toBe(true)
    expect(rowOf(objects, 'Note').private).toBe(true)
  })

  it('references an existing place by handle without minting a row', () => {
    const objects = buildPersonObjects(
      {
        given: 'Tú',
        surname: 'Nguyễn',
        gender: 1,
        birth: { place: { kind: 'existing', handle: 'p-hoian', label: 'Hội An' } },
      },
      counter()
    )
    expect(rowsOf(objects, 'Place')).toHaveLength(0)
    expect(rowOf(objects, 'Event').place).toBe('p-hoian')
  })
})
