import { describe, expect, it } from 'vitest'
import {
  AmbiguousFamilyError,
  offeredRelatives,
  planAddRelative,
  type Anchor,
  type FamilyLink,
} from '@/lib/tree/add-relative'
import { FEMALE, MALE, UNKNOWN } from '@/lib/people/gender'

const family = (over: Partial<FamilyLink> = {}): FamilyLink => ({
  handle: 'F1',
  father: null,
  mother: null,
  children: [],
  ...over,
})

const anchor = (over: Partial<Anchor> = {}): Anchor => ({
  handle: 'ME',
  gender: MALE,
  parentFamily: null,
  families: [],
  ...over,
})

describe('offeredRelatives', () => {
  it('does not offer a second father when one is recorded', () => {
    const offered = offeredRelatives(
      anchor({ parentFamily: family({ father: 'DAD', mother: null }) })
    )
    expect(offered).not.toContain('father')
    expect(offered).toContain('mother')
  })

  it('treats Gramps’ empty-string parent as nobody', () => {
    // The API returns "" rather than null for a missing parent, and the
    // chart's normaliser passes it straight through.
    const offered = offeredRelatives(anchor({ parentFamily: family({ father: '', mother: '' }) }))
    expect(offered).toContain('father')
    expect(offered).toContain('mother')
  })

  it('always offers children, siblings and a partner', () => {
    expect(offeredRelatives(anchor())).toEqual(
      expect.arrayContaining(['son', 'daughter', 'brother', 'sister', 'partner'])
    )
  })

  it('never offers the open "child" kind — the ring has the gendered pair', () => {
    expect(offeredRelatives(anchor())).not.toContain('child')
  })
})

describe('planAddRelative', () => {
  it('fills the empty parent slot of an existing family, so siblings gain the parent too', () => {
    const plan = planAddRelative(
      anchor({ parentFamily: family({ handle: 'F9', father: 'DAD', children: ['ME', 'SIB'] }) }),
      'mother'
    )
    expect(plan.gender).toBe(FEMALE)
    expect(plan.steps).toEqual([
      { op: 'set-parent', family: 'F9', role: 'mother', person: { kind: 'new' } },
    ])
  })

  it('invents a parent family only when the anchor has no recorded parents', () => {
    const plan = planAddRelative(anchor(), 'father')
    expect(plan.steps).toEqual([
      {
        op: 'create-family',
        father: { kind: 'new' },
        mother: null,
        children: [{ kind: 'handle', handle: 'ME' }],
      },
    ])
  })

  it('adds a sibling to the family the anchor is a child of — never a new one', () => {
    const plan = planAddRelative(
      anchor({ parentFamily: family({ handle: 'F3', father: 'DAD', mother: 'MUM' }) }),
      'sister'
    )
    expect(plan.gender).toBe(FEMALE)
    expect(plan.steps).toEqual([{ op: 'add-child', family: 'F3', child: { kind: 'new' } }])
  })

  it('links parentless siblings together, so naming a parent later reaches both', () => {
    const plan = planAddRelative(anchor(), 'brother')
    expect(plan.steps).toEqual([
      {
        op: 'create-family',
        father: null,
        mother: null,
        children: [{ kind: 'handle', handle: 'ME' }, { kind: 'new' }],
      },
    ])
  })

  it('puts a child in the anchor’s only family without being asked', () => {
    const plan = planAddRelative(
      anchor({ families: [family({ handle: 'F5', father: 'ME', mother: 'WIFE' })] }),
      'son'
    )
    expect(plan.steps).toEqual([{ op: 'add-child', family: 'F5', child: { kind: 'new' } }])
  })

  it('refuses to guess which partner a child belongs to', () => {
    const two = anchor({
      families: [
        family({ handle: 'F5', father: 'ME', mother: 'FIRST' }),
        family({ handle: 'F6', father: 'ME', mother: 'SECOND' }),
      ],
    })
    expect(() => planAddRelative(two, 'daughter')).toThrow(AmbiguousFamilyError)
    // …and takes the answer once the form has it.
    expect(planAddRelative(two, 'daughter', { familyHandle: 'F6' }).steps).toEqual([
      { op: 'add-child', family: 'F6', child: { kind: 'new' } },
    ])
  })

  it('seats a lone parent by their own gender', () => {
    expect(planAddRelative(anchor({ gender: FEMALE }), 'son').steps).toEqual([
      {
        op: 'create-family',
        father: null,
        mother: { kind: 'handle', handle: 'ME' },
        children: [{ kind: 'new' }],
      },
    ])
  })

  it('seats a partner in the opposite slot, and defaults their gender to the other one', () => {
    const plan = planAddRelative(anchor({ gender: MALE }), 'partner')
    expect(plan.gender).toBe(FEMALE)
    expect(plan.steps).toEqual([
      {
        op: 'create-family',
        father: { kind: 'handle', handle: 'ME' },
        mother: { kind: 'new' },
        children: [],
      },
    ])
  })

  it('still seats a same-sex couple rather than refusing the relationship', () => {
    const plan = planAddRelative(anchor({ gender: MALE }), 'partner', { gender: MALE })
    expect(plan.steps).toEqual([
      {
        op: 'create-family',
        father: { kind: 'handle', handle: 'ME' },
        mother: { kind: 'new' },
        children: [],
      },
    ])
  })

  it('reuses an empty placeholder family instead of leaving it behind', () => {
    // A family row with the anchor alone and no children is a leftover, not a
    // union anybody recorded on purpose.
    const plan = planAddRelative(
      anchor({ gender: MALE, families: [family({ handle: 'F7', father: 'ME', mother: '' })] }),
      'partner'
    )
    expect(plan.steps).toEqual([
      { op: 'set-parent', family: 'F7', role: 'mother', person: { kind: 'new' } },
    ])
  })

  it('leaves a solo family that HAS children alone — a new partner is not their parent', () => {
    const plan = planAddRelative(
      anchor({
        gender: MALE,
        families: [family({ handle: 'F8', father: 'ME', mother: '', children: ['KID'] })],
      }),
      'partner'
    )
    expect(plan.steps[0]?.op).toBe('create-family')
  })

  it('gives an unknown-gender anchor a partner whose gender is left open', () => {
    const plan = planAddRelative(anchor({ gender: UNKNOWN }), 'partner')
    expect(plan.gender).toBe(UNKNOWN)
  })

  it('treats an open "child" slot like son/daughter, with gender from the form', () => {
    const plan = planAddRelative(
      anchor({ families: [family({ handle: 'F5', father: 'ME', mother: 'WIFE' })] }),
      'child',
      { gender: FEMALE }
    )
    expect(plan.gender).toBe(FEMALE)
    expect(plan.steps).toEqual([{ op: 'add-child', family: 'F5', child: { kind: 'new' } }])
  })

  it('leaves an open child slot’s gender unknown when the form didn’t say', () => {
    expect(planAddRelative(anchor(), 'child').gender).toBe(UNKNOWN)
  })

  it('refuses to guess which partner an open child slot belongs to', () => {
    const two = anchor({
      families: [
        family({ handle: 'F5', father: 'ME', mother: 'FIRST' }),
        family({ handle: 'F6', father: 'ME', mother: 'SECOND' }),
      ],
    })
    expect(() => planAddRelative(two, 'child')).toThrow(AmbiguousFamilyError)
    expect(planAddRelative(two, 'child', { familyHandle: 'F5' }).steps).toEqual([
      { op: 'add-child', family: 'F5', child: { kind: 'new' } },
    ])
  })
})
