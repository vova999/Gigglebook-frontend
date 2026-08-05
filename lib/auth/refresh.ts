/**
 * Shared access-token freshness logic, per house. Token refresh ALWAYS
 * targets the house's own Gramps Web API (the auth issuer) — never any other
 * service. The Gramps ApiClient and the social client refresh the ACTIVE
 * house; the merged remembrance calendar and switcher badges refresh
 * non-active houses in the background via ensureFreshHouseToken.
 */

import {
  getActiveHouse,
  getHouse,
  updateHouseTokens,
  type HouseSession,
} from '@/lib/auth/sessions'
import { isTokenExpired, logout } from '@/lib/auth/tokens'

// Single-flight per house: concurrent callers share one in-flight refresh.
const refreshPromises = new Map<string, Promise<string | null>>()

async function doRefresh(houseId: string, isActive: boolean): Promise<string | null> {
  const house = getHouse(houseId)
  if (!house?.refreshToken) {
    return null
  }

  try {
    // Gramps backend expects the refresh token via Authorization header
    const response = await fetch(`${house.serverUrl}/api/token/refresh/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${house.refreshToken}`,
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      // Definitively dead refresh token: sign the ACTIVE house out. A
      // background house is never removed here — the calendar degrades
      // loudly ("sign in again") instead of silently losing a family.
      if ((response.status === 401 || response.status === 403) && isActive) {
        console.warn('Refresh token invalid, signing out of this family')
        logout()
      }
      return null
    }

    const data = await response.json()
    const newAccessToken = data.access_token

    if (newAccessToken) {
      updateHouseTokens(houseId, newAccessToken, data.refresh_token || house.refreshToken)
      return newAccessToken
    }

    return null
  } catch (error) {
    console.error('Token refresh failed:', error)
    // Don't logout on network errors - the user might just be offline
    return null
  }
}

function refreshFor(houseId: string, isActive: boolean): Promise<string | null> {
  const inFlight = refreshPromises.get(houseId)
  if (inFlight) return inFlight

  const promise = doRefresh(houseId, isActive).finally(() => {
    refreshPromises.delete(houseId)
  })
  refreshPromises.set(houseId, promise)
  return promise
}

/**
 * Exchange the refresh token for a new access token — ACTIVE house.
 */
export async function refreshAccessToken(): Promise<string | null> {
  const house = getActiveHouse()
  if (!house) return null
  return refreshFor(house.id, true)
}

/**
 * Return a non-expired access token for the ACTIVE house, refreshing first
 * when needed.
 */
export async function ensureFreshAccessToken(): Promise<string | null> {
  const house = getActiveHouse()
  if (!house) return null

  if (!isTokenExpired(house.accessToken)) {
    return house.accessToken
  }

  return refreshFor(house.id, true)
}

/**
 * Return a non-expired access token for ANY house (background fetches:
 * merged calendar, switcher badges). Never signs the house out on failure.
 */
export async function ensureFreshHouseToken(house: HouseSession): Promise<string | null> {
  const current = getHouse(house.id) ?? house
  if (!isTokenExpired(current.accessToken)) {
    return current.accessToken
  }
  const isActive = getActiveHouse()?.id === current.id
  return refreshFor(current.id, isActive)
}
