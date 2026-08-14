import { describe, expect, it } from 'vitest'
import {
  withNoteHandles,
  withTagHandles,
  withMediaRefAdded,
  withMediaRefRemoved,
  withPortrait,
} from '@/lib/people/edit-lists'

const PERSON = {
  handle: 'p1',
  gender: 1,
  event_ref_list: [{ ref: 'e1' }],
  family_list: ['f1'],
  note_list: ['n1'],
  tag_list: ['t1'],
  media_list: [
    { _class: 'MediaRef', ref: 'm-portrait', rect: [10, 10, 90, 90] },
    { _class: 'MediaRef', ref: 'm-wedding' },
    { _class: 'MediaRef', ref: 'm-house' },
  ],
}

describe('withNoteHandles / withTagHandles', () => {
  it('replaces exactly one list and NOTHING else', () => {
    const next = withNoteHandles(PERSON, ['n1', 'n2'])
    expect(next.note_list).toEqual(['n1', 'n2'])
    expect(next.media_list).toEqual(PERSON.media_list)
    expect(next.tag_list).toEqual(['t1'])
    expect(next.event_ref_list).toEqual(PERSON.event_ref_list)
    expect(next.family_list).toEqual(PERSON.family_list)

    const tagged = withTagHandles(PERSON, [])
    expect(tagged.tag_list).toEqual([])
    expect(tagged.note_list).toEqual(['n1'])
  })
})

describe('withMediaRefAdded', () => {
  it('appends a fresh reference', () => {
    const next = withMediaRefAdded(PERSON, 'm-new')
    expect(next.media_list).toHaveLength(4)
    expect(next.media_list?.[3]).toEqual({ _class: 'MediaRef', ref: 'm-new' })
  })

  it('attaching the same photo twice is a no-op', () => {
    const next = withMediaRefAdded(PERSON, 'm-wedding')
    expect(next.media_list).toEqual(PERSON.media_list)
  })

  it('starts the list for a person with no photos', () => {
    const bare = { note_list: [] as string[], media_list: undefined }
    expect(withMediaRefAdded(bare, 'm-first').media_list).toEqual([
      { _class: 'MediaRef', ref: 'm-first' },
    ])
  })
})

describe('withMediaRefRemoved', () => {
  it('detaches only the named reference', () => {
    const next = withMediaRefRemoved(PERSON, 'm-wedding')
    expect(next.media_list?.map((ref) => ref.ref)).toEqual(['m-portrait', 'm-house'])
  })
})

describe('withPortrait', () => {
  it('moves the chosen photo to the front, crop intact, order of the rest kept', () => {
    const next = withPortrait(PERSON, 'm-house')
    expect(next.media_list?.map((ref) => ref.ref)).toEqual(['m-house', 'm-portrait', 'm-wedding'])
    // the old portrait's crop rides along untouched
    expect(next.media_list?.[1]?.rect).toEqual([10, 10, 90, 90])
  })

  it('leaves the list alone when the photo is not attached', () => {
    expect(withPortrait(PERSON, 'm-elsewhere').media_list).toEqual(PERSON.media_list)
  })
})
