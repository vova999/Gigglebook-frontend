// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The edit page saves birth and death as two `saveVitalEvent` calls. Both
 * may name the same brand-new place ("born and died in Hanoi") — sharing one
 * `newPlaces` map across the calls must yield ONE Place row, matching the
 * dedup `buildPersonObjects` does on the add flow. Before the map existed,
 * each call POSTed its own place and the tree grew a duplicate per save.
 */

const post = vi.fn()
vi.mock('@/lib/api/client', () => ({
  apiClient: {
    post: (...args: unknown[]) => post(...args),
    get: vi.fn(),
    put: vi.fn(),
  },
}))

const { saveVitalEvent } = await import('../../lib/api/vital-events')

/** The transaction a create answers with, wrapped the way apiClient wraps it. */
function txnAdding(objectClass: string, handle: string) {
  return { data: [{ type: 'add', _class: objectClass, handle, new: { _class: objectClass } }] }
}

beforeEach(() => {
  post.mockReset()
  let places = 0
  let events = 0
  post.mockImplementation(async (url: string) => {
    if (url === '/api/places/') return txnAdding('Place', `place-${++places}`)
    if (url === '/api/events/') return txnAdding('Event', `event-${++events}`)
    throw new Error(`unexpected POST ${url}`)
  })
})

const placePostBodies = () =>
  post.mock.calls.filter(([url]) => url === '/api/places/').map(([, body]) => body)

const eventPostBodies = () =>
  post.mock.calls.filter(([url]) => url === '/api/events/').map(([, body]) => body)

describe('saveVitalEvent place dedup', () => {
  it('creates one Place row when birth and death share a newPlaces map', async () => {
    const newPlaces = new Map<string, string>()
    let person: Record<string, unknown> = {}

    const birth = await saveVitalEvent({
      person,
      which: 'birth',
      newPlaces,
      place: { kind: 'new', name: 'Hanoi' },
    })
    expect(birth.kind).toBe('event-created')
    if (birth.kind === 'event-created') person = birth.person

    // Case and stray spaces must not defeat the match — same rule as
    // buildPersonObjects' lowercased-name key.
    const death = await saveVitalEvent({
      person,
      which: 'death',
      newPlaces,
      place: { kind: 'new', name: '  HANOI ' },
    })
    expect(death.kind).toBe('event-created')

    expect(placePostBodies()).toHaveLength(1)
    const [birthEvent, deathEvent] = eventPostBodies() as { place?: string }[]
    expect(birthEvent?.place).toBe('place-1')
    expect(deathEvent?.place).toBe('place-1')
  })

  it('still creates distinct rows for distinct names', async () => {
    const newPlaces = new Map<string, string>()
    const birth = await saveVitalEvent({
      person: {},
      which: 'birth',
      newPlaces,
      place: { kind: 'new', name: 'Hanoi' },
    })
    expect(birth.kind).toBe('event-created')
    await saveVitalEvent({
      person: birth.kind === 'event-created' ? birth.person : {},
      which: 'death',
      newPlaces,
      place: { kind: 'new', name: 'Huế' },
    })
    expect(placePostBodies()).toHaveLength(2)
  })

  it('never creates a place for an existing pick or an empty name', async () => {
    await saveVitalEvent({
      person: {},
      which: 'birth',
      place: { kind: 'existing', handle: 'known-1', label: 'Hanoi' },
    })
    await saveVitalEvent({
      person: {},
      which: 'birth',
      place: { kind: 'new', name: '   ' },
    })
    expect(placePostBodies()).toHaveLength(0)
  })
})
