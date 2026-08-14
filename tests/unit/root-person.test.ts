import { describe, expect, it } from 'vitest'
import { pickRootPerson } from '@/lib/tree/root-person'

describe('pickRootPerson', () => {
  it('opens the tree on you when you have claimed a record', () => {
    expect(pickRootPerson({ claimed: 'I0007' })).toEqual({ grampsId: 'I0007', source: 'claim' })
  })

  it('has nothing to centre on when nobody knows who you are', () => {
    expect(pickRootPerson({})).toBeNull()
    expect(pickRootPerson({ url: null, stored: null, claimed: null })).toBeNull()
  })

  it('lets a link win — following ?person= is an explicit request', () => {
    expect(pickRootPerson({ url: 'I0100', stored: 'I0050', claimed: 'I0007' })).toEqual({
      grampsId: 'I0100',
      source: 'url',
    })
  })

  it('prefers a deliberately saved home person over the claim', () => {
    expect(pickRootPerson({ stored: 'I0050', claimed: 'I0007' })).toEqual({
      grampsId: 'I0050',
      source: 'setting',
    })
  })

  it('treats blank strings as absent, so an empty ?person= falls through', () => {
    expect(pickRootPerson({ url: '  ', claimed: 'I0007' })).toEqual({
      grampsId: 'I0007',
      source: 'claim',
    })
  })
})
