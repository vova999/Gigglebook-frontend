/**
 * People API Module
 * API client for Person operations
 */

import { apiClient } from './client'
import { genderLabel } from '@/lib/people/gender'
import { personName } from '@/lib/people/person-name'
import { extractYear } from '@/lib/home/gramps-dates'
import type { Person, PersonProfile } from '@/types/models'
import type { PaginatedResponse } from '@/types/api'

/**
 * Is this reference a Gramps ID ("I2206", "P0002") rather than a handle?
 *
 * Deliberately a test for the ID and not for the handle: the set of valid
 * handles varies with how a tree was created, while an ID is always a short
 * prefix plus a number. Skipping the test the other way round is what broke
 * the tree — see `grampsIdFor`.
 *
 * The bound on the prefix is what makes it safe, and it is not arbitrary.
 * Measured over every object in a real 10,627-object tree, an unbounded
 * `[A-Za-z]+\d+` claims ten genuine handles ("KKCKQCSXWETLKEO307" — base-36,
 * all letters but the last), each of which would then skip translation and
 * fail exactly as before. At four letters there are no such collisions, and
 * real IDs there run one letter plus four or seven digits.
 *
 * Erring toward `false` is free: an unrecognised ID costs one lookup that
 * 404s and hands the ref back unchanged. Erring toward `true` is a bug.
 */
export function isGrampsId(ref: string): boolean {
  return /^[A-Za-z]{1,4}\d{1,10}$/.test(ref)
}

/**
 * People API endpoints
 */
export const peopleApi = {
  /**
   * Get list of people
   */
  getPeople: async (params?: {
    page?: number
    pageSize?: number
    sort?: string
  }): Promise<{ data: Person[]; totalCount: number }> => {
    const queryParams = new URLSearchParams()

    // Gramps paginates only when BOTH `page` and `pagesize` are present:
    // `pagesize` on its own is ignored and the ENTIRE tree comes back. So a
    // caller asking for a page size gets page 1 unless it says otherwise —
    // otherwise the limit is silently inert. Omit both to fetch everyone on
    // purpose; `totalCount` comes from the X-Total-Count header either way.
    if (params?.pageSize) {
      queryParams.set('pagesize', params.pageSize.toString())
      queryParams.set('page', (params.page ?? 1).toString())
    } else if (params?.page) {
      queryParams.set('page', params.page.toString())
    }
    if (params?.sort) queryParams.set('sort', params.sort)

    // Always include basic profile data for names - matching gramps-web exactly.
    // `media_list` rides along so the list can show each person's portrait —
    // it is the smallest of the reference lists (about 18 bytes a head, 4% of
    // this response) and the only one anything here draws.
    queryParams.set('locale', 'en')
    queryParams.set('profile', 'self')
    queryParams.set('keys', 'gramps_id,profile,change,handle,media_list')

    const endpoint = `/api/people/?${queryParams.toString()}`
    const response = await apiClient.get<Person[]>(endpoint)

    if ('data' in response) {
      // The API returns an array directly
      const responseData = response.data

      // Check if it's an array (expected format)
      if (Array.isArray(responseData)) {
        // Use total count from response header if available
        const totalCount = (response as any).totalCount || responseData.length
        return {
          data: responseData,
          totalCount: totalCount
        }
      }

      // Check if it's a paginated response object
      if (responseData && typeof responseData === 'object' && 'data' in responseData) {
        return {
          data: (responseData as any).data || [],
          totalCount: (responseData as any).total_count || (responseData as any).totalCount || (responseData as any).data?.length || 0
        }
      }

      // Try to handle as single item
      if (responseData && typeof responseData === 'object') {
        return {
          data: [responseData as Person],
          totalCount: 1
        }
      }

      return {
        data: [],
        totalCount: 0
      }
    }

    throw new Error(response.error || 'Failed to fetch people')
  },

  /**
   * Get single person by handle
   */
  getPerson: async (handle: string, options?: { profile?: boolean }): Promise<Person> => {
    const queryParams = new URLSearchParams()
    // Gramps expects named profile sections ("all", "self", …), not a boolean flag.
    if (options?.profile) queryParams.set('profile', 'all')

    const endpoint = `/api/people/${handle}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    const response = await apiClient.get<Person>(endpoint)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch person')
  },

  /**
   * Find a person by their Gramps ID (`I2157`) rather than their handle.
   * `/api/people/{id}` accepts ONLY handles, so this goes through the list
   * endpoint's filter.
   */
  findByGrampsId: async (
    grampsId: string,
    options?: { profile?: boolean }
  ): Promise<Person | null> => {
    const queryParams = new URLSearchParams({ gramps_id: grampsId })
    if (options?.profile) queryParams.set('profile', 'all')

    const response = await apiClient.get<Person[]>(`/api/people/?${queryParams.toString()}`)
    if ('data' in response && Array.isArray(response.data)) {
      return response.data[0] ?? null
    }
    return null
  },

  /**
   * Load a person from whatever the URL happens to carry.
   *
   * Person routes are keyed by handle, but plenty of links hold a Gramps ID
   * instead — the whole tree view addresses people that way (its root, its
   * selection, `?person=`), and a Gramps ID is what a person would ever
   * bookmark or type. Handles are tried first (the common case, one
   * request); a miss falls back to the ID lookup rather than showing
   * "Person not found" for a person who plainly exists.
   */
  resolvePerson: async (ref: string, options?: { profile?: boolean }): Promise<Person> => {
    try {
      return await peopleApi.getPerson(ref, options)
    } catch (error) {
      const found = await peopleApi.findByGrampsId(ref, options)
      if (found) return found
      throw error
    }
  },

  /**
   * The Gramps ID for whatever a URL happened to carry.
   *
   * The tree addresses people by Gramps ID — its charts resolve their root
   * through Gramps filter rules (`DegreesOfSeparation`, `IsLessThanNth…`),
   * which accept nothing else and return an empty set for a handle. But most
   * links hold a handle, because that is what person routes are keyed by.
   *
   * Only a ref that is NOT already an ID costs a request — see `isGrampsId`,
   * which tests the ID's shape rather than the handle's. Testing for a handle
   * was the wrong way round: handles are not reliably long lowercase hex (a
   * tree imported from desktop Gramps carries short base-36 ones such as
   * "004KQCGYT27EEPQHK"), so a real handle that failed the test was passed
   * through untranslated and the tree announced "No data found for this
   * person" about someone who plainly exists.
   *
   * A genuine miss returns the ref for the caller's own not-found path to
   * report. A transient failure — network blip, 401 mid-refresh, 5xx —
   * THROWS, because reporting one of those as "no such person" is the same
   * bug wearing a different hat.
   */
  grampsIdFor: async (ref: string): Promise<string> => {
    if (isGrampsId(ref)) return ref

    const response = await apiClient.get<Person>(`/api/people/${ref}?keys=gramps_id`)
    if ('data' in response && response.data) return response.data.gramps_id || ref
    // Not a handle after all (an ID with an unusual prefix, or a stale link):
    // hand it back and let the chart report it.
    const code = 'code' in response ? response.code : undefined
    if (code === 404 || code === 422) return ref
    throw new Error(response.error || 'Could not look up that person')
  },

  /**
   * Create new person
   */
  createPerson: async (data: Partial<Person>): Promise<Person> => {
    const response = await apiClient.post<Person>('/api/people/', data)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to create person')
  },

  /**
   * Update person
   */
  updatePerson: async (handle: string, data: Partial<Person>): Promise<Person> => {
    const response = await apiClient.put<Person>(`/api/people/${handle}`, data)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to update person')
  },

  /**
   * Delete person
   */
  deletePerson: async (handle: string): Promise<void> => {
    const response = await apiClient.delete(`/api/people/${handle}`)

    if ('error' in response) {
      throw new Error(response.error || 'Failed to delete person')
    }
  },

  /**
   * Get person's families (as spouse)
   */
  getPersonFamilies: async (handle: string) => {
    const response = await apiClient.get<any[]>(`/api/people/${handle}/families`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch person families')
  },

  /**
   * Get person's parent families
   */
  getPersonParentFamilies: async (handle: string) => {
    const response = await apiClient.get<any[]>(`/api/people/${handle}/parent_families`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch parent families')
  },

  /**
   * Get person's timeline (events)
   */
  getPersonTimeline: async (handle: string) => {
    const response = await apiClient.get<any[]>(`/api/people/${handle}/timeline`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch person timeline')
  },

  /**
   * Get person's media
   */
  getPersonMedia: async (handle: string) => {
    const response = await apiClient.get<any[]>(`/api/people/${handle}/media`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch person media')
  },
}

/**
 * Helper functions for person data
 */

/**
 * Get full name of person
 */
export function getPersonName(person: Person): string {
  return personName(person)
}

/**
 * Get person's birth year.
 *
 * Both of these read through `extractYear`, which copes with the two shapes
 * the API actually returns. They used to take `date.dateval[0]` directly,
 * which is wrong twice over: a person fetched WITH a profile carries
 * `date` as a formatted STRING ("1962", "about 1950-03"), so `.dateval` is
 * undefined; and on a raw date object `dateval` is (day, month, year), so
 * index 0 is the day, not the year. The profile page therefore said "No
 * life events recorded" for everyone who had a birth date.
 */
export function getPersonBirthYear(person: Person): number | null {
  return extractYear(person.profile?.birth?.date)
}

/**
 * Get person's death year
 */
export function getPersonDeathYear(person: Person): number | null {
  return extractYear(person.profile?.death?.date)
}

/**
 * Does the profile actually carry this event?
 *
 * Gramps hands back `profile.birth` / `profile.death` as `{}` when the person
 * has no such event — and `{}` is truthy, so a bare `person.profile?.death`
 * test reads every living person as departed. Ask for content, not presence.
 */
export function hasProfileEvent(event?: PersonProfile['death']): boolean {
  return Boolean(event && Object.keys(event).length > 0)
}

/**
 * The place name on a profile event, however the API spelled it.
 *
 * A profile event carries `place` as a formatted STRING (plus a duplicate
 * `place_name`), not the Place object the page assumed — `place.name` was
 * always undefined, so birth and death places never rendered. Objects are
 * still accepted because events fetched without a profile do nest one.
 */
export function profileEventPlace(event?: PersonProfile['death']): string {
  if (!event) return ''
  const raw = event as unknown as { place?: unknown; place_name?: unknown }
  if (typeof raw.place_name === 'string' && raw.place_name) return raw.place_name
  if (typeof raw.place === 'string') return raw.place
  const nested = raw.place as { name?: unknown } | null | undefined
  return typeof nested?.name === 'string' ? nested.name : ''
}

/**
 * Check if person is living (no death date and birth within last 100 years)
 */
export function isPersonLiving(person: Person): boolean {
  const deathYear = getPersonDeathYear(person)
  if (deathYear) return false

  const birthYear = getPersonBirthYear(person)
  if (!birthYear) return true // Unknown, assume living

  const currentYear = new Date().getFullYear()
  return (currentYear - birthYear) < 100
}

/**
 * Get gender label. Codes are Gramps': 0 = female, 2 = unknown — see
 * lib/people/gender.ts, which this used to contradict.
 */
export function getGenderLabel(gender?: number): string {
  return genderLabel(gender)
}
