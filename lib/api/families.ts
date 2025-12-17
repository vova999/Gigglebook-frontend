/**
 * Families API Module
 * API client for Family operations
 */

import { apiClient } from './client'
import type { Family } from '@/types/models'

/**
 * Families API endpoints
 */
export const familiesApi = {
  /**
   * Get list of families
   */
  getFamilies: async (params?: {
    page?: number
    pageSize?: number
  }): Promise<Family[]> => {
    const queryParams = new URLSearchParams()

    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.pageSize) queryParams.set('pagesize', params.pageSize.toString())

    const endpoint = `/api/families/?${queryParams.toString()}`
    const response = await apiClient.get<Family[]>(endpoint)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch families')
  },

  /**
   * Get single family by handle
   */
  getFamily: async (handle: string): Promise<Family> => {
    const response = await apiClient.get<Family>(`/api/families/${handle}`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to fetch family')
  },

  /**
   * Create new family
   */
  createFamily: async (data: Partial<Family>): Promise<Family> => {
    const response = await apiClient.post<Family>('/api/families/', data)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to create family')
  },

  /**
   * Update family
   */
  updateFamily: async (handle: string, data: Partial<Family>): Promise<Family> => {
    const response = await apiClient.put<Family>(`/api/families/${handle}`, data)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to update family')
  },

  /**
   * Delete family
   */
  deleteFamily: async (handle: string): Promise<void> => {
    const response = await apiClient.delete(`/api/families/${handle}`)

    if ('error' in response) {
      throw new Error(response.error || 'Failed to delete family')
    }
  },

  /**
   * Add child to family
   */
  addChild: async (handle: string, childHandle: string, relationship?: { frel?: string; mrel?: string }): Promise<Family> => {
    const data = {
      child_handle: childHandle,
      ...relationship,
    }

    const response = await apiClient.post<Family>(`/api/families/${handle}/children`, data)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to add child to family')
  },

  /**
   * Remove child from family
   */
  removeChild: async (handle: string, childHandle: string): Promise<Family> => {
    const response = await apiClient.delete<Family>(`/api/families/${handle}/children/${childHandle}`)

    if ('data' in response) {
      return response.data
    }

    throw new Error(response.error || 'Failed to remove child from family')
  },
}

/**
 * Helper functions for family data
 */

/**
 * Get relationship type label
 */
export function getRelationshipLabel(relationship?: string): string {
  const labels: Record<string, string> = {
    Married: 'Married',
    Unmarried: 'Unmarried',
    'Civil Union': 'Civil Union',
    Unknown: 'Unknown',
    Other: 'Other',
  }
  return labels[relationship || 'Unknown'] || relationship || 'Unknown'
}

/**
 * Get family display name (e.g., "John Smith & Jane Doe")
 */
export function getFamilyDisplayName(family: Family, peopleData?: Record<string, { name: string }>): string {
  const parts = []

  if (family.father_handle && peopleData?.[family.father_handle]) {
    parts.push(peopleData[family.father_handle].name)
  } else if (family.father_handle) {
    parts.push('Father')
  }

  if (family.mother_handle && peopleData?.[family.mother_handle]) {
    parts.push(peopleData[family.mother_handle].name)
  } else if (family.mother_handle) {
    parts.push('Mother')
  }

  if (parts.length === 0) {
    return `Family ${family.gramps_id}`
  }

  return parts.join(' & ')
}
