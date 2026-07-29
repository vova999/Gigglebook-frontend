/**
 * People API Module
 * API client for Person operations
 */

import { apiClient } from './client'
import type { Person } from '@/types/models'
import type { PaginatedResponse } from '@/types/api'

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
    query?: string
    sort?: string
  }): Promise<{ data: Person[]; totalCount: number }> => {
    const queryParams = new URLSearchParams()

    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.pageSize) queryParams.set('pagesize', params.pageSize.toString())
    if (params?.sort) queryParams.set('sort', params.sort)

    // Always include basic profile data for names - matching gramps-web exactly
    queryParams.set('locale', 'en')
    queryParams.set('profile', 'self')
    queryParams.set('keys', 'gramps_id,profile,change,handle')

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
  if (person.profile?.name_display) {
    return person.profile.name_display
  }

  const parts = []
  if (person.name_given) parts.push(person.name_given)
  if (person.name_surname) parts.push(person.name_surname)
  if (person.name_suffix) parts.push(person.name_suffix)

  return parts.join(' ') || 'Unknown'
}

/**
 * Get person's birth year
 */
export function getPersonBirthYear(person: Person): number | null {
  if (person.profile?.birth?.date) {
    const dateVal = person.profile.birth.date.dateval
    if (dateVal && dateVal.length > 0) {
      return dateVal[0]
    }
  }
  return null
}

/**
 * Get person's death year
 */
export function getPersonDeathYear(person: Person): number | null {
  if (person.profile?.death?.date) {
    const dateVal = person.profile.death.date.dateval
    if (dateVal && dateVal.length > 0) {
      return dateVal[0]
    }
  }
  return null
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
 * Get gender label
 */
export function getGenderLabel(gender?: number): string {
  const labels: Record<number, string> = {
    0: 'Unknown',
    1: 'Male',
    2: 'Female',
    3: 'Other',
  }
  return labels[gender ?? 0] || 'Unknown'
}
