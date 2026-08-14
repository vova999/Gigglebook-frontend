import { describe, expect, it } from 'vitest'
import { nameFields, withEditedName } from '@/lib/people/edit-name'

// Shaped exactly like a person off the Gramps API.
const PERSON = {
  _class: 'Person',
  handle: '21282cc3',
  gramps_id: 'I2157',
  gender: 1,
  private: false,
  event_ref_list: [{ ref: 'e1' }],
  family_list: ['f1'],
  note_list: ['n1'],
  primary_name: {
    first_name: 'Ngọc Tú',
    suffix: '',
    nick: '',
    call: '',
    title: '',
    type: 'Birth Name',
    surname_list: [{ surname: 'Nguyễn', prefix: '', primary: true, connector: '', origintype: '' }],
  },
}

describe('nameFields', () => {
  it('reads the name out of primary_name, where the API actually keeps it', () => {
    expect(nameFields(PERSON)).toEqual({
      name_given: 'Ngọc Tú',
      name_surname: 'Nguyễn',
      name_prefix: '',
      name_suffix: '',
      name_nick: '',
      name_call: '',
      name_title: '',
      gender: 1,
      private: false,
    })
  })

  it('reads the call name, title and privacy flag', () => {
    const person = {
      ...PERSON,
      private: true,
      primary_name: { ...PERSON.primary_name, call: 'Tú', title: 'Ông' },
    }
    const fields = nameFields(person)
    expect(fields.name_call).toBe('Tú')
    expect(fields.name_title).toBe('Ông')
    expect(fields.private).toBe(true)
  })

  it('gives a blank form rather than throwing on a person with no name yet', () => {
    expect(nameFields({}).name_given).toBe('')
    expect(nameFields(null).name_surname).toBe('')
  })

  it('falls back to unknown for a gender code Gramps would not write', () => {
    expect(nameFields({ gender: 9 }).gender).toBe(2)
  })
})

describe('withEditedName', () => {
  it('changes the name and NOTHING else — events and families must survive', () => {
    const edited = withEditedName(PERSON, { name_given: 'Tú', name_surname: 'Trần' })
    expect(edited.primary_name.first_name).toBe('Tú')
    expect(edited.primary_name.surname_list[0].surname).toBe('Trần')
    expect(edited.event_ref_list).toEqual(PERSON.event_ref_list)
    expect(edited.family_list).toEqual(PERSON.family_list)
    expect(edited.note_list).toEqual(PERSON.note_list)
    expect(edited.handle).toBe('21282cc3')
  })

  it('keeps the parts of the Name the form does not own', () => {
    const edited = withEditedName(PERSON, { name_given: 'Tú' })
    expect(edited.primary_name.type).toBe('Birth Name')
    expect(edited.primary_name.surname_list[0].primary).toBe(true)
  })

  it('keeps additional surnames — a second one is not the form’s to drop', () => {
    const twoSurnames = {
      ...PERSON,
      primary_name: {
        ...PERSON.primary_name,
        surname_list: [
          { surname: 'Nguyễn', prefix: '', primary: true },
          { surname: 'Trần', prefix: '', primary: false },
        ],
      },
    }
    const edited = withEditedName(twoSurnames, { name_surname: 'Lê' })
    expect(edited.primary_name.surname_list.map((s) => s.surname)).toEqual(['Lê', 'Trần'])
  })

  it('invents a surname row for a person who had none', () => {
    const nameless = { gender: 0, primary_name: { first_name: 'Mai' } }
    const edited = withEditedName(nameless, { name_surname: 'Phạm' })
    expect(edited.primary_name.surname_list).toEqual([
      { connector: '', origintype: '', primary: true, surname: 'Phạm', prefix: '' },
    ])
  })

  it('leaves gender alone when the edit does not mention it', () => {
    expect(withEditedName(PERSON, { name_given: 'Tú' }).gender).toBe(1)
    expect(withEditedName(PERSON, { gender: 0 }).gender).toBe(0)
  })

  it('writes the call name and title into the Name', () => {
    const edited = withEditedName(PERSON, { name_call: 'Tú', name_title: 'Bà' })
    expect(edited.primary_name.call).toBe('Tú')
    expect(edited.primary_name.title).toBe('Bà')
    // and the rest of the name survives
    expect(edited.primary_name.first_name).toBe('Ngọc Tú')
  })

  it('flips the privacy flag without touching anything else', () => {
    const edited = withEditedName(PERSON, { private: true })
    expect(edited.private).toBe(true)
    expect(edited.event_ref_list).toEqual(PERSON.event_ref_list)
    // and an edit that stays silent about privacy keeps the recorded value
    const sealed = { ...PERSON, private: true }
    expect(withEditedName(sealed, { name_given: 'Tú' }).private).toBe(true)
  })
})
