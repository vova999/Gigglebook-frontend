import { describe, expect, it } from 'vitest'
import { personPortrait, portraitRect } from '@/lib/people/portrait'
import { mediaApi } from '@/lib/api/media'

// Shapes taken from the live tree: I0044 carries two references, the second
// of which crops him out of a four-man group shot; I0046's single reference
// has `rect: []`, the API's way of saying "no crop".
const uncropped = { _class: 'MediaRef', ref: 'B1AUFQV7H8R9NR4SZM', rect: [] }
const groupShot = { _class: 'MediaRef', ref: '238CGQ939HG18SS5MG', rect: [51, 19, 59, 33] }
const twoPhotos = { media_list: [uncropped, groupShot] }

describe('personPortrait', () => {
  it('is the FIRST reference — Gramps has no portrait flag', () => {
    expect(personPortrait(twoPhotos)?.handle).toBe('B1AUFQV7H8R9NR4SZM')
  })

  it('carries the crop that frames this person inside a group photo', () => {
    expect(personPortrait({ media_list: [groupShot] })).toEqual({
      handle: '238CGQ939HG18SS5MG',
      rect: [51, 19, 59, 33],
    })
  })

  it('reads `ref`, not `handle` — a MediaRef has no `handle`', () => {
    expect(personPortrait({ media_list: [{ handle: 'X' } as never] })).toBeNull()
  })

  it('is null for anyone with no photos', () => {
    expect(personPortrait({ media_list: [] })).toBeNull()
    expect(personPortrait({})).toBeNull()
    expect(personPortrait(null)).toBeNull()
  })
})

describe('portraitRect', () => {
  it('drops the empty array the API sends for an uncropped reference', () => {
    expect(portraitRect([])).toBeUndefined()
    expect(portraitRect(undefined)).toBeUndefined()
  })

  // Verified against the live API: /cropped/50/50/50/50/thumbnail/200 and
  // /cropped/60/20/50/10/... both answer 500, so a rect enclosing no area
  // must fall back to the whole image rather than render as a broken photo.
  it('drops a rect that encloses nothing', () => {
    expect(portraitRect([50, 50, 50, 50])).toBeUndefined()
    expect(portraitRect([60, 20, 50, 10])).toBeUndefined()
    expect(portraitRect([0, 0, 0, 0])).toBeUndefined()
  })

  it('clamps to the percentage range and rounds to whole path segments', () => {
    expect(portraitRect([-5, 10.4, 120, 33.6])).toEqual([0, 10, 100, 34])
  })

  it('drops anything that is not four finite numbers', () => {
    expect(portraitRect([1, 2, 3])).toBeUndefined()
    expect(portraitRect([1, 2, 3, 4, 5])).toBeUndefined()
    expect(portraitRect(['1', 2, 3, 4])).toBeUndefined()
    expect(portraitRect([1, 2, 3, NaN])).toBeUndefined()
  })
})

describe('getMediaThumbnailUrl', () => {
  // The crop is PATH segments, not query parameters — a `?x1=…` URL is just
  // an uncropped thumbnail with ignored junk on the end.
  it('puts the crop in the path, before the thumbnail size', () => {
    expect(mediaApi.getMediaThumbnailUrl('M1', 200, [51, 19, 59, 33])).toContain(
      '/api/media/M1/cropped/51/19/59/33/thumbnail/200'
    )
  })

  it('asks for a plain thumbnail when there is no crop', () => {
    expect(mediaApi.getMediaThumbnailUrl('M1', 200)).toContain('/api/media/M1/thumbnail/200')
  })
})
