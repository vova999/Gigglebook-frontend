/**
 * Shared access-token freshness logic. Token refresh ALWAYS targets the
 * Gramps Web API (the auth issuer) — never any other service. Both the
 * Gramps ApiClient and the social API client (separate host) use this.
 */

import { API_URL } from '@/lib/constants'
import {
  getAccessToken,
  getRefreshToken,
  isTokenExpired,
  storeAuthTokens,
  logout,
} from '@/lib/auth/tokens'

let refreshPromise: Promise<string | null> | null = null

/**
 * Exchange the refresh token for a new access token at the Gramps Web API.
 * Concurrent callers share a single in-flight request.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = doRefresh()
  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

async function doRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken()

  if (!refreshToken) {
    // Don't logout here, just return null
    return null
  }

  try {
    // Gramps backend expects refresh token via Authorization header
    const response = await fetch(`${API_URL}/api/token/refresh/`, {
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
 * Return a non-expired access token, refreshing first when needed.
 */
export async function ensureFreshAccessToken(): Promise<string | null> {
  const token = getAccessToken()

  if (!token) {
    return null
  }

  if (!isTokenExpired(token)) {
    return token
  }

  return refreshAccessToken()
}
