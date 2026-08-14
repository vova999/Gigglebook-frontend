/**
 * Identity claims & placement requests — "this person record is me".
 *
 * All calls act on the ACTIVE house (its Gramps token proves which family
 * you're speaking in). Claim rules live in the backend: one record per
 * member, rejections name the holder, keepers can release anyone
 * (docs/MEMBERSHIP_DESIGN.md).
 */

import { ensureFreshAccessToken, ensureFreshHouseToken } from '@/lib/auth/refresh'
import type { HouseSession } from '@/lib/auth/sessions'
import type { SocialProfile } from '@/types/social'

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

export function isIdentityAvailable(): boolean {
  return BASE_URL !== ''
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await ensureFreshAccessToken()
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers as Record<string, string> | undefined),
    },
  })
  if (!response.ok) {
    const detail = await response
      .json()
      .then((d) => d?.detail)
      .catch(() => undefined)
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** The family roster — who is who (claims included). */
export async function getRoster(): Promise<SocialProfile[]> {
  return request<SocialProfile[]>('/v1/profiles')
}

/**
 * Who you are in a SPECIFIC (possibly non-active) family — fetched with
 * that house's own token. Null on any failure: the settings summary treats
 * missing identity info as "unknown", never as an error page.
 */
export async function getMyProfileIn(house: HouseSession): Promise<SocialProfile | null> {
  if (!BASE_URL) return null
  try {
    const token = await ensureFreshHouseToken(house)
    if (!token) return null
    const response = await fetch(`${BASE_URL}/v1/me/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) return null
    return (await response.json()) as SocialProfile
  } catch {
    return null
  }
}

/** Claim a person record as yourself (null releases your claim). */
export async function claimPerson(personHandle: string | null): Promise<SocialProfile> {
  return request<SocialProfile>('/v1/me/profile', {
    method: 'PUT',
    body: JSON.stringify({ personHandle }),
  })
}

/** Release a claim — your own, or (as keeper) anyone's. */
export async function releaseClaim(profileId: string): Promise<void> {
  await request<void>(`/v1/profiles/${profileId}/claim`, { method: 'DELETE' })
}

// ── placement requests ("I'm not in the tree yet") ──────────────────────────

export interface PlacementInput {
  fullName: string
  birthDate?: string
  relation?: string
  anchorHandle?: string
  anchorLabel?: string
  note?: string
}

export interface PlacementRequestInfo extends PlacementInput {
  id: string
  status: string
  requestedBy: string
  createdAt: string
}

export async function requestPlacement(input: PlacementInput): Promise<PlacementRequestInfo> {
  return request<PlacementRequestInfo>('/v1/placement-requests', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/** Keeper-only: the pending queue. */
export async function listPlacementRequests(): Promise<PlacementRequestInfo[]> {
  return request<PlacementRequestInfo[]>('/v1/placement-requests')
}

export async function resolvePlacementRequest(
  id: string,
  status: 'done' | 'dismissed'
): Promise<PlacementRequestInfo> {
  return request<PlacementRequestInfo>(`/v1/placement-requests/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  })
}
