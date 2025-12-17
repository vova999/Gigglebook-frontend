import { apiClient } from './client'
import type { Citation } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * Confidence Level Constants
 */
export const CONFIDENCE_LEVELS = [
  { value: 0, label: 'Very Low', color: 'destructive' },
  { value: 1, label: 'Low', color: 'secondary' },
  { value: 2, label: 'Normal', color: 'default' },
  { value: 3, label: 'High', color: 'default' },
  { value: 4, label: 'Very High', color: 'default' },
] as const

/**
 * Get all citations
 */
export async function getCitations(): Promise<ApiResponse<Citation[]> | ApiError> {
  return apiClient.get<Citation[]>('/api/citations/')
}

/**
 * Get single citation by handle
 */
export async function getCitation(handle: string): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.get<Citation>(`/api/citations/${handle}`)
}

/**
 * Create new citation
 */
export async function createCitation(
  data: Partial<Citation>
): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.post<Citation>('/api/citations/', data)
}

/**
 * Update citation
 */
export async function updateCitation(
  handle: string,
  data: Partial<Citation>
): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.put<Citation>(`/api/citations/${handle}`, data)
}

/**
 * Delete citation
 */
export async function deleteCitation(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete<void>(`/api/citations/${handle}`)
}
