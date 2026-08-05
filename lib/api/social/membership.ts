/**
 * Membership API — VietFam accounts, invites, house sessions
 * (docs/MEMBERSHIP_DESIGN.md). Two auth flavors:
 *   · identity endpoints send the VietFam identity token;
 *   · invite creation/revocation sends the ACTIVE HOUSE's Gramps token
 *     (only a family owner can mint invites — proved by that token).
 */

import { ensureFreshAccessToken } from '@/lib/auth/refresh'
import { getIdentity, storeIdentity, type Identity } from '@/lib/auth/identity'

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

export interface InvitePreview {
  id: string
  treeId: string
  familyLabel: string
  role: number
  createdBy: string
  uses: number
  revoked: boolean
  expiresAt?: string | null
  /** Person-targeted invite: "this invite is for Bảo" — links on accept. */
  personHandle?: string | null
  personLabel?: string | null
}

export interface HouseSessionGrant {
  serverUrl: string
  treeId: string
  familyLabel: string
  accessToken: string
  refreshToken?: string | null
}

export interface MembershipInfo {
  id: string
  treeId: string
  familyLabel: string
  role: number
  joinedAt: string
}

export function isMembershipAvailable(): boolean {
  return BASE_URL !== ''
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${BASE_URL}${path}`, { ...init, headers })
  if (!response.ok) {
    const detail = await response
      .json()
      .then((d) => d?.detail)
      .catch(() => undefined)
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${response.status})`)
  }
  return (await response.json()) as T
}

// ── identity ────────────────────────────────────────────────────────────────

export async function registerAccount(
  email: string,
  password: string,
  displayName: string
): Promise<Identity> {
  const identity = await request<Identity>('/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName }),
  })
  storeIdentity(identity)
  return identity
}

export async function loginAccount(email: string, password: string): Promise<Identity> {
  const identity = await request<Identity>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  storeIdentity(identity)
  return identity
}

// ── invites ─────────────────────────────────────────────────────────────────

export async function getInvitePreview(inviteId: string): Promise<InvitePreview> {
  return request<InvitePreview>(`/v1/invites/${inviteId}`)
}

/** Owner-only; authenticated with the active house's Gramps token. */
export async function createInvite(
  familyLabel: string,
  role: number = 1,
  person?: { handle: string; label: string } | null
): Promise<InvitePreview> {
  const grampsToken = await ensureFreshAccessToken()
  return request<InvitePreview>(
    '/v1/invites',
    {
      method: 'POST',
      body: JSON.stringify({
        familyLabel,
        role,
        personHandle: person?.handle ?? null,
        personLabel: person?.label ?? null,
      }),
    },
    grampsToken
  )
}

export async function acceptInvite(inviteId: string): Promise<HouseSessionGrant> {
  const identity = getIdentity()
  if (!identity) throw new Error('Sign in to your VietFam account first')
  return request<HouseSessionGrant>(
    `/v1/invites/${inviteId}/accept`,
    { method: 'POST' },
    identity.token
  )
}

// ── memberships ─────────────────────────────────────────────────────────────

export async function myMemberships(): Promise<MembershipInfo[]> {
  const identity = getIdentity()
  if (!identity) return []
  return request<MembershipInfo[]>('/v1/me/memberships', {}, identity.token)
}

export async function membershipSession(membershipId: string): Promise<HouseSessionGrant> {
  const identity = getIdentity()
  if (!identity) throw new Error('Sign in to your VietFam account first')
  return request<HouseSessionGrant>(
    `/v1/me/memberships/${membershipId}/session`,
    { method: 'POST' },
    identity.token
  )
}

export async function linkCurrentHouse(familyLabel: string): Promise<MembershipInfo> {
  const identity = getIdentity()
  if (!identity) throw new Error('Sign in to your VietFam account first')
  const grampsToken = await ensureFreshAccessToken()
  if (!grampsToken) throw new Error('No active family session to link')
  return request<MembershipInfo>(
    '/v1/me/link-current-house',
    {
      method: 'POST',
      body: JSON.stringify({ grampsAccessToken: grampsToken, familyLabel }),
    },
    identity.token
  )
}
