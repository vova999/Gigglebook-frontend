import { API_URL } from '@/lib/constants'
import {
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
  storeAuthTokens,
  logout,
} from '@/lib/auth/tokens'
import type { ApiResponse, ApiError, ApiRequestOptions } from '@/types/api'

/**
 * API Client for Gramps Web API
 */
export class ApiClient {
  private baseUrl: string
  private isRefreshing: boolean = false
  private refreshPromise: Promise<string | null> | null = null

  constructor(baseUrl: string = API_URL) {
    // Use direct backend URL for both client and server
    this.baseUrl = baseUrl
  }

  /**
   * Get valid access token, refreshing if necessary
   */
  private async getValidAccessToken(): Promise<string | null> {
    const token = getAccessToken()

    if (!token) {
      return null
    }

    if (!isTokenExpired(token)) {
      return token
    }

    // If already refreshing, wait for that request
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise
    }

    // Start refresh process
    this.isRefreshing = true
    this.refreshPromise = this.refreshAccessToken()

    try {
      const newToken = await this.refreshPromise
      return newToken
    } finally {
      this.isRefreshing = false
      this.refreshPromise = null
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(): Promise<string | null> {
    const refreshToken = getRefreshToken()

    if (!refreshToken) {
      // Don't logout here, just return null
      return null
    }

    try {
      // Gramps backend expects refresh token via Authorization header
      const response = await fetch(`${this.baseUrl}/api/token/refresh/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${refreshToken}`,
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        // Only logout if the refresh token is definitively invalid (403 or 401)
        if (response.status === 401 || response.status === 403) {
          console.warn('Refresh token invalid, logging out')
          logout()
        }
        return null
      }

      const data = await response.json()
      const newAccessToken = data.access_token

      if (newAccessToken) {
        storeAuthTokens(newAccessToken, data.refresh_token || refreshToken)
        return newAccessToken
      }

      return null
    } catch (error) {
      console.error('Token refresh failed:', error)
      // Don't logout on network errors - the user might just be offline
      return null
    }
  }

  /**
   * Ensure endpoint has trailing slash before query params (required by Gramps backend)
   */
  private normalizeEndpoint(endpoint: string): string {
    // Split path and query string
    const queryIndex = endpoint.indexOf('?')

    if (queryIndex !== -1) {
      // Has query string - add slash before the ?
      const path = endpoint.substring(0, queryIndex)
      const queryString = endpoint.substring(queryIndex)

      if (!path.endsWith('/')) {
        return `${path}/${queryString}`
      }
      return endpoint
    } else {
      // No query string - add slash at end if not present
      if (!endpoint.endsWith('/')) {
        return `${endpoint}/`
      }
      return endpoint
    }
  }

  /**
   * Make authenticated API request
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requestOptions: ApiRequestOptions = {}
  ): Promise<ApiResponse<T> | ApiError> {
    const { skipAuth = false, signal } = requestOptions

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }

      // Add authorization header if not skipping auth
      if (!skipAuth) {
        const token = await this.getValidAccessToken()
        if (token) {
          headers.Authorization = `Bearer ${token}`
        }
      }

      // Merge with options headers
      if (options.headers) {
        Object.assign(headers, options.headers)
      }

      // Normalize endpoint to have trailing slash (prevents CORS preflight redirects)
      const normalizedEndpoint = this.normalizeEndpoint(endpoint)
      const fullUrl = `${this.baseUrl}${normalizedEndpoint}`

      const response = await fetch(fullUrl, {
        ...options,
        headers,
        signal,
      })

      // Handle non-OK responses
      if (!response.ok) {
        if (response.status === 401 && !skipAuth) {
          // Don't automatically logout - try to refresh first
          const token = getAccessToken()
          if (token) {
            // Try to refresh the token
            const newToken = await this.refreshAccessToken()
            if (newToken) {
              // Retry the request with the new token
              headers.Authorization = `Bearer ${newToken}`
              const retryResponse = await fetch(fullUrl, {
                ...options,
                headers,
                signal,
              })

              if (retryResponse.ok) {
                const data = await retryResponse.json()
                return { data: data as T }
              }

              // If retry also fails with 401, return the error but don't logout
              if (retryResponse.status === 401) {
                return { error: 'Unauthorized', code: 401 }
              }

              // Handle other errors from retry
              const retryErrorData = await retryResponse.json().catch(() => ({}))
              return {
                error: retryErrorData.error || retryErrorData.message || `HTTP ${retryResponse.status}`,
                message: retryErrorData.message,
                code: retryResponse.status,
              }
            }
          }
          // Return unauthorized error without logging out
          return { error: 'Unauthorized', code: 401 }
        }

        const errorData = await response.json().catch(() => ({}))
        return {
          error: errorData.error || errorData.message || `HTTP ${response.status}`,
          message: errorData.message,
          code: response.status,
        }
      }

      // Parse successful response
      const data = await response.json()

      // Get total count from header if available
      const totalCount = response.headers.get('X-Total-Count')

      // Check if it's a paginated response with a data property
      if (data && typeof data === 'object' && 'data' in data) {
        // Return the full response object for paginated endpoints
        return { data: data as T }
      }

      // If we have a total count header, include it in the response
      if (totalCount) {
        return {
          data: data as T,
          totalCount: parseInt(totalCount, 10)
        } as any
      }

      return { data: data as T }
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return { error: 'Request cancelled', code: 0 }
        }
        if (error.message === 'Failed to fetch') {
          return { error: 'Network error', code: 0 }
        }
        return { error: error.message, code: 0 }
      }
      return { error: 'Unknown error occurred', code: 0 }
    }
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, options?: ApiRequestOptions): Promise<ApiResponse<T> | ApiError> {
    return this.request<T>(endpoint, { method: 'GET' }, options)
  }

  /**
   * POST request
   */
  async post<T>(
    endpoint: string,
    payload?: unknown,
    options?: ApiRequestOptions
  ): Promise<ApiResponse<T> | ApiError> {
    return this.request<T>(
      endpoint,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      options
    )
  }

  /**
   * PUT request
   */
  async put<T>(
    endpoint: string,
    payload?: unknown,
    options?: ApiRequestOptions
  ): Promise<ApiResponse<T> | ApiError> {
    return this.request<T>(
      endpoint,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      options
    )
  }

  /**
   * DELETE request
   */
  async delete<T>(
    endpoint: string,
    options?: ApiRequestOptions
  ): Promise<ApiResponse<T> | ApiError> {
    return this.request<T>(endpoint, { method: 'DELETE' }, options)
  }

  /**
   * Login with username and password
   */
  async login(username: string, password: string): Promise<ApiResponse<AuthResponse> | ApiError> {
    const response = await this.request<AuthResponse>(
      '/api/token',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      { skipAuth: true }
    )

    if ('data' in response && response.data) {
      const { access_token, refresh_token } = response.data
      if (access_token) {
        storeAuthTokens(access_token, refresh_token)
      }
    }

    return response
  }

  /**
   * Register new user
   */
  async register(
    username: string,
    password: string,
    email: string,
    fullName?: string
  ): Promise<ApiResponse<AuthResponse> | ApiError> {
    return this.request<AuthResponse>(
      '/api/users/',
      {
        method: 'POST',
        body: JSON.stringify({
          username,
          password,
          email,
          full_name: fullName,
        }),
      },
      { skipAuth: true }
    )
  }

  /**
   * Logout
   */
  logout(): void {
    logout()
  }
}

/**
 * Auth response from login/register
 */
interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

/**
 * Export singleton instance
 */
export const apiClient = new ApiClient()
