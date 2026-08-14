import { describe, expect, it } from 'vitest'
import { personName } from '@/lib/people/person-name'

describe('personName', () => {
  it('reads primary_name — the shape the giỗ calendar actually receives', () => {
    // `keys=handle,profile,primary_name` with no `profile=` parameter returns
    // primary_name only. The old composer ignored it, so every ancestor in
    // the remembrance calendar read "Unknown".
    expect(
      personName({
        primary_name: { first_name: 'Ngọc Tú', surname_list: [{ surname: 'Nguyễn' }] },
      })
    ).toBe('Nguyễn Ngọc Tú')
  })

  it('puts the surname first — Vietnamese order, like the tree', () => {
    expect(personName({ name_given: 'Ngọc Tú', name_surname: 'Nguyễn' })).toBe('Nguyễn Ngọc Tú')
  })

  it('reads the profile section when the query asked for one', () => {
    expect(personName({ profile: { name_given: 'Mai', name_surname: 'Trần' } })).toBe('Trần Mai')
  })

  it('keeps a suffix at the end', () => {
    expect(
      personName({ name_given: 'Hùng', name_surname: 'Lê', name_suffix: 'Jr.' })
    ).toBe('Lê Hùng Jr.')
  })

  it('handles a person with no surname without a stray comma', () => {
    expect(personName({ primary_name: { first_name: 'محمد', surname_list: [{ surname: '' }] } })).toBe(
      'محمد'
    )
    // Gramps' own display string for that person is ", محمد".
    expect(personName({ profile: { name_display: ', محمد' } })).toBe('محمد')
  })

  it('normalises the comma out of name_display when nothing else is there', () => {
    expect(personName({ profile: { name_display: 'Nguyễn, Ngọc Tú' } })).toBe('Nguyễn Ngọc Tú')
  })

  it('says Unknown only when there is genuinely no name', () => {
    expect(personName({})).toBe('Unknown')
    expect(personName(null)).toBe('Unknown')
    expect(personName({ primary_name: { first_name: '  ' } })).toBe('Unknown')
  })
})
