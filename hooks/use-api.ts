import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import type { ApiResponse, ApiError, QueryOptions } from '@/types/api'

/**
 * Hook for making GET requests with React Query
 * Supports both old (endpoint string) and new (options object) signatures
 */
export function useApiQuery<T>(
  endpointOrOptions: string | UseQueryOptions<T>,
  legacyOptions?: UseQueryOptions<ApiResponse<T> | ApiError>,
  legacyEnabled: boolean = true
) {
  // Handle new signature (options object)
  if (typeof endpointOrOptions === 'object') {
    return useQuery(endpointOrOptions as UseQueryOptions<T>)
  }

  // Handle old signature (endpoint string) - for backward compatibility
  const endpoint = endpointOrOptions
  return useQuery({
    queryKey: [endpoint],
    queryFn: () => apiClient.get<T>(endpoint),
    enabled: legacyEnabled,
    ...legacyOptions,
  })
}

/**
 * Build query string from query options
 */
export function buildQueryString(options: QueryOptions): string {
  const params = new URLSearchParams()

  if (options.page !== undefined) {
    params.append('page', options.page.toString())
  }

  if (options.pageSize !== undefined) {
    params.append('page_size', options.pageSize.toString())
  }

  if (options.sort && options.sort.length > 0) {
    params.append('sort', options.sort.join(','))
  }

  if (options.filter) {
    params.append('filter', options.filter)
  }

  if (options.extend && options.extend.length > 0) {
    params.append('extend', options.extend.join(','))
  }

  if (options.profile) {
    params.append('profile', options.profile)
  }

  if (options.locale) {
    params.append('locale', options.locale)
  }

  const queryString = params.toString()
  return queryString ? `?${queryString}` : ''
}

/**
 * Hook to get database metadata
 */
export function useMetadata() {
  return useApiQuery('/api/metadata/', undefined, true)
}

/**
 * Hook to search
 */
export function useSearch(query: string, enabled: boolean = true) {
  return useApiQuery(`/api/search/?query=${encodeURIComponent(query)}`, undefined, enabled)
}
