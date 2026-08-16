import { API_URL } from '@/lib/constants'
import { getAccessToken, storeAuthTokens, logout } from '@/lib/auth/tokens'
import { ensureFreshAccessToken, refreshAccessToken } from '@/lib/auth/refresh'
import type { ApiResponse, ApiError, ApiRequestOptions } from '@/types/api'

/**
 * API Client for Gramps Web API
 */
export class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string = API_URL) {
    // Use direct backend URL for both client and server
    this.baseUrl = baseUrl
  }

  /**
   * Get valid access token, refreshing if necessary.
   * Refresh always targets the Gramps Web API (see lib/auth/refresh.ts).
   */
  private async getValidAccessToken(): Promise<string | null> {
    return ensureFreshAccessToken()
  }

  /**
   * The Gramps backend is strict about trailing slashes, in BOTH directions:
   * collection endpoints require one (`/api/people/`), while detail and
   * sub-resource endpoints reject one (`/api/people/{handle}/` → 404).
   * So only auto-append a slash to bare collection roots (`/api/people`,
   * `/api/token`) and otherwise trust the path exactly as the caller wrote it.
   */
  private normalizeEndpoint(endpoint: string): string {
    const queryIndex = endpoint.indexOf('?')
    const path = queryIndex === -1 ? endpoint : endpoint.substring(0, queryIndex)
    const queryString = queryIndex === -1 ? '' : endpoint.substring(queryIndex)

    // Single path segment after /api (a collection root) → ensure trailing slash.
    if (/^\/api\/[^/]+$/.test(path)) {
      return `${path}/${queryString}`
    }
    return endpoint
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
            const newToken = await refreshAccessToken()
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
 * A raw `fetch` that carries the Gramps token and survives its expiry.
 *
 * `ApiClient.request` refreshes before every call and retries once on 401,
 * but it also insists on JSON bodies. Media upload and download move BYTES,
 * so they call `fetch` directly — and used to do it with whatever
 * `getAccessToken()` happened to be holding. Gramps access tokens live 15
 * minutes, so a session left idle any longer failed the upload outright
 * ("UNAUTHORIZED") while every other write in the app quietly refreshed.
 *
 * A `File` or `Blob` body may be sent twice; a streaming body may not, so
 * this is for the byte endpoints, not a general-purpose wrapper.
 */
export async function authedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  // `new Headers(init.headers)` rather than a spread: headers may arrive as a
  // Headers instance or an entry array, and spreading either yields {} —
  // silently dropping them.
  const send = async (token: string | null) => {
    const headers = new Headers(init.headers)
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return fetch(url, { ...init, headers })
  }

  const response = await send(await ensureFreshAccessToken())
  if (response.status !== 401) return response

  // A token can still die between our freshness check and the server reading
  // it — clock skew, a restarted server, a session revoked elsewhere.
  const refreshed = await refreshAccessToken()
  return refreshed ? send(refreshed) : response
}

/**
 * What actually went wrong, in the words the server used.
 *
 * Gramps reports errors in two shapes: object endpoints answer
 * `{"error": {"code", "message"}}`, while the JWT layer answers a bare
 * `{"message": "Token has expired"}`. Reading only the first turned every
 * auth failure into the HTTP reason phrase — a user trying to add a photo
 * was told "UNAUTHORIZED" and nothing else.
 */
export function grampsErrorMessage(
  payload: unknown,
  response: Response,
  fallback: string
): string {
  const body = payload as { error?: { message?: unknown }; message?: unknown } | null
  if (typeof body?.error?.message === 'string') return body.error.message
  if (typeof body?.message === 'string') return body.message
  return response.statusText || fallback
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
