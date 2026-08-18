import { describe, expect, it } from 'vitest'
import {
  placeLabel,
  placeNameValue,
  placeTitle,
  placeType,
  placeTypeOptions,
  placeUpdatePayload,
  toPlaceName,
} from '@/lib/api/places'
import type { Place } from '@/types/models'

/**
 * The payload the API actually returns for a place — abridged from
 * `GET /api/places/?gramps_id=P0002`. `name` is a PlaceName OBJECT and the
 * type lives under `place_type`; reading `place.name` / `place.type` directly
 * crashed the place page with "Objects are not valid as a React child".
 */
const apiPlace = {
  _class: 'Place',
  gramps_id: 'P0002',
  handle: 'c96587262ed43fdb37bf04bdb7f',
  change: 1383986851,
  code: '',
  lat: '',
  long: '',
  name: { _class: 'PlaceName', value: 'PA', lang: '' },
  place_type: 'State',
  title: 'PA, USA',
} as unknown as Place

describe('placeLabel', () => {
  it('unwraps the PlaceName object the API returns', () => {
    expect(placeLabel(apiPlace)).toBe('PA')
  })

  it('always returns a string, never the raw object React would choke on', () => {
    expect(typeof placeLabel(apiPlace)).toBe('string')
  })

  it('accepts a bare string, which hand-written rows still carry', () => {
    expect(placeLabel({ ...apiPlace, name: 'Làng Sen' })).toBe('Làng Sen')
  })

  it('falls back to the title, then the gramps id, when there is no name', () => {
    expect(placeLabel({ ...apiPlace, name: undefined })).toBe('PA, USA')
    expect(placeLabel({ ...apiPlace, name: { value: '' }, title: '' } as Place)).toBe('P0002')
  })
})

describe('placeTitle', () => {
  it('prefers the desktop-maintained title, which tells duplicate names apart', () => {
    // Eight rows named "Madison" are indistinguishable by bare name; the
    // title ("Madison, WI, USA") is what makes an existing row pickable.
    expect(placeTitle(apiPlace)).toBe('PA, USA')
  })

  it('falls back to the bare name for app-created places, which have no title yet', () => {
    expect(placeTitle({ ...apiPlace, title: '' } as Place)).toBe('PA')
    expect(placeTitle({ ...apiPlace, title: '   ' } as Place)).toBe('PA')
  })
})

describe('placeType', () => {
  it('reads place_type, the field the API actually sends', () => {
    expect(placeType(apiPlace)).toBe('State')
  })

  it('is an empty string when untyped, so `if (type)` still short-circuits', () => {
    expect(placeType({ ...apiPlace, place_type: undefined })).toBe('')
  })

  it('unwraps the PlaceType object some backends send, as the reference client does', () => {
    const boxed = { ...apiPlace, place_type: { _class: 'PlaceType', string: 'Province' } } as Place
    expect(placeType(boxed)).toBe('Province')
    // The point of unwrapping: what comes back must be safe as a React child.
    expect(typeof placeType(boxed)).toBe('string')
  })
})

describe('placeNameValue', () => {
  it('reads the recorded name', () => {
    expect(placeNameValue(apiPlace)).toBe('PA')
    expect(placeNameValue({ ...apiPlace, name: 'Làng Sen' })).toBe('Làng Sen')
  })

  it('does NOT fall back to title or gramps id the way placeLabel does', () => {
    // An edit form seeded from the display fallback would write "PA, USA" —
    // or "P0002" — back as the place's real name.
    expect(placeNameValue({ ...apiPlace, name: undefined })).toBe('')
    expect(placeLabel({ ...apiPlace, name: undefined })).toBe('PA, USA')
  })
})

describe('placeTypeOptions', () => {
  it('offers the standard Gramps types the old hand-written list was missing', () => {
    expect(placeTypeOptions()).toEqual(expect.arrayContaining(['Province', 'Town', 'Village']))
  })

  it('keeps a custom type selectable so saving cannot silently drop it', () => {
    expect(placeTypeOptions('Ancestral Hall')[0]).toBe('Ancestral Hall')
  })

  it('does not duplicate a type it already offers', () => {
    const options = placeTypeOptions('City')
    expect(options.filter((type) => type === 'City')).toHaveLength(1)
  })
})

describe('placeUpdatePayload', () => {
  const full = {
    ...apiPlace,
    placeref_list: [{ _class: 'PlaceRef', ref: 'abc' }],
    name_list: [{ _class: 'PlaceName', value: 'Pennsylvania' }],
    citation_list: ['cite1'],
    // Server-computed, and rejected on the way back in.
    profile: { name: 'PA' },
    backlinks: { event: ['e1'] },
  } as unknown as Place

  it('carries the handle and _class a replace-semantics PUT needs', () => {
    // Without these the server rebuilds a Place with handle=None and answers
    // 400 "Error while updating object" — every save failed.
    const payload = placeUpdatePayload(full, { lat: '40.0' })
    expect(payload.handle).toBe(full.handle)
    expect(payload._class).toBe('Place')
  })

  it('preserves the fields the form does not edit', () => {
    // PUT replaces rather than merges, so anything omitted here is DELETED.
    const payload = placeUpdatePayload(full, { lat: '40.0' })
    expect(payload.placeref_list).toEqual(full.placeref_list)
    expect(payload.name_list).toEqual(full.name_list)
    expect(payload.citation_list).toEqual(full.citation_list)
  })

  it('drops the server-computed keys the API will not accept back', () => {
    const payload = placeUpdatePayload(full, {}) as Record<string, unknown>
    expect(payload).not.toHaveProperty('profile')
    expect(payload).not.toHaveProperty('backlinks')
  })

  it('applies the edits over the stored values', () => {
    const payload = placeUpdatePayload(full, { lat: '40.0', name: toPlaceName('Pennsylvania') })
    expect(payload.lat).toBe('40.0')
    expect(payload.name).toEqual({ _class: 'PlaceName', value: 'Pennsylvania' })
    expect(payload.long).toBe(full.long)
  })
})

describe('toPlaceName', () => {
  it('builds the nested shape the API requires on write', () => {
    expect(toPlaceName('  Huế  ')).toEqual({ _class: 'PlaceName', value: 'Huế' })
  })
})
