import { describe, expect, it } from 'vitest'
import { isGrampsId } from '@/lib/api/people'

/**
 * Which refs need translating before the tree can use them.
 *
 * The charts resolve their root through Gramps filter rules, which accept a
 * Gramps ID and return an empty set for a handle — so a handle that slips
 * through untranslated makes the tree announce "No data found for this
 * person" about someone who plainly exists.
 *
 * This tests the ID's shape rather than the handle's, and that is the whole
 * point: the set of valid IDs is fixed, while what a handle looks like
 * depends on how the tree was created. The previous test — a 16+ character
 * lowercase-hex match on the HANDLE — was the bug.
 */
describe('isGrampsId', () => {
  it('recognises the ids Gramps generates', () => {
    expect(isGrampsId('I2206')).toBe(true)
    expect(isGrampsId('P0002')).toBe(true)
    expect(isGrampsId('F0012')).toBe(true)
  })

  it('recognises a custom multi-letter prefix', () => {
    expect(isGrampsId('IND0001')).toBe(true)
  })

  it('rejects the hex handles most links carry', () => {
    expect(isGrampsId('103f3e56e7b11db58ceba5863042')).toBe(false)
    expect(isGrampsId('c96587262ed43fdb37bf04bdb7f')).toBe(false)
  })

  it('rejects the short base-36 handles imported trees carry', () => {
    // From gramps-web's own fixtures. The old handle-shaped test — long
    // lowercase hex — passed this straight through as if it were an id.
    expect(isGrampsId('004KQCGYT27EEPQHK')).toBe(false)
  })

  it('rejects the uuid handles a real tree is mostly made of', () => {
    // 2,122 of 2,206 people in the live test tree look like this. The old
    // hex test rejected them for the hyphens and skipped translation, which
    // is the "No data found for this person" bug in the tree view.
    expect(isGrampsId('43152095-8033-4a03-b49e-dc39505217ed')).toBe(false)
  })

  it('rejects base-36 handles that happen to end in a digit', () => {
    // The trap: all letters but the last character, so an unbounded
    // `[A-Za-z]+\d+` claims them. Ten of these exist in the live test tree,
    // and each one skipping translation breaks the tree for that person.
    expect(isGrampsId('KKCKQCSXWETLKEO307')).toBe(false)
    expect(isGrampsId('LONKQCYLAWQIWEYGV3')).toBe(false)
    expect(isGrampsId('GOTJQCWRPXZGLKYOD5')).toBe(false)
  })

  it('rejects junk rather than treating it as an id', () => {
    expect(isGrampsId('')).toBe(false)
    expect(isGrampsId('I')).toBe(false)
    expect(isGrampsId('2206')).toBe(false)
  })

  it('errs toward false, which only costs a lookup', () => {
    // An unusually long prefix is not recognised — that is the safe
    // direction: the lookup 404s and the ref is handed back unchanged.
    expect(isGrampsId('PERSON0001')).toBe(false)
  })
})
