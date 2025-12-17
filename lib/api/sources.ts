import { apiClient } from './client'
import type { Source } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * Get all sources
 */
export async function getSources(): Promise<ApiResponse<Source[]> | ApiError> {
  return apiClient.get<Source[]>('/api/sources/')
}

/**
 * Get single source by handle
 */
export async function getSource(handle: string): Promise<ApiResponse<Source> | ApiError> {
  return apiClient.get<Source>(`/api/sources/${handle}`)
}

/**
 * Create new source
 */
export async function createSource(data: Partial<Source>): Promise<ApiResponse<Source> | ApiError> {
  return apiClient.post<Source>('/api/sources/', data)
}

/**
 * Update source
 */
export async function updateSource(
  handle: string,
  data: Partial<Source>
): Promise<ApiResponse<Source> | ApiError> {
  return apiClient.put<Source>(`/api/sources/${handle}`, data)
}

/**
 * Delete source
 */
export async function deleteSource(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete<void>(`/api/sources/${handle}`)
}

/**
 * Get source abbreviation or title
 */
export function getSourceLabel(source: Source): string {
  return source.abbrev || source.title || 'Untitled Source'
}
