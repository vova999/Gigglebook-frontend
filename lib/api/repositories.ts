import { apiClient } from './client'
import type { ApiResponse, ApiError } from '@/types/api'
import type { Repository } from '@/types/models'

/**
 * Repository types supported by Gramps
 */
export const REPOSITORY_TYPES = [
  'Library',
  'Cemetery',
  'Church',
  'Archive',
  'Album',
  'Web site',
  'Bookstore',
  'Collection',
  'Safe',
  'Unknown',
] as const

export type RepositoryType = (typeof REPOSITORY_TYPES)[number]

/**
 * Get all repositories
 */
export async function getRepositories(): Promise<ApiResponse<Repository[]> | ApiError> {
  return apiClient.get<Repository[]>('/api/repositories/')
}

/**
 * Get single repository by handle
 */
export async function getRepository(handle: string): Promise<ApiResponse<Repository> | ApiError> {
  return apiClient.get<Repository>(`/api/repositories/${handle}`)
}

/**
 * Create new repository
 */
export async function createRepository(
  data: Partial<Repository>
): Promise<ApiResponse<Repository> | ApiError> {
  return apiClient.post<Repository>('/api/repositories/', data)
}

/**
 * Update repository
 */
export async function updateRepository(
  handle: string,
  data: Partial<Repository>
): Promise<ApiResponse<Repository> | ApiError> {
  return apiClient.put<Repository>(`/api/repositories/${handle}`, data)
}

/**
 * Delete repository
 */
export async function deleteRepository(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete(`/api/repositories/${handle}`)
}

/**
 * Get icon for repository type
 */
export function getRepositoryIcon(type?: string): string {
  switch (type) {
    case 'Library':
      return '📚'
    case 'Cemetery':
      return '⚰️'
    case 'Church':
      return '⛪'
    case 'Archive':
      return '📁'
    case 'Album':
      return '📔'
    case 'Web site':
      return '🌐'
    case 'Bookstore':
      return '📖'
    case 'Collection':
      return '🗂️'
    case 'Safe':
      return '🔒'
    case 'Unknown':
    default:
      return '📦'
  }
}

/**
 * Get repository label for display
 */
export function getRepositoryLabel(repository: Repository): string {
  return repository.name || repository.gramps_id || 'Unnamed Repository'
}
