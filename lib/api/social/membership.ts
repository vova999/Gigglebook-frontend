/**
 * Membership API — VietFam accounts, invites, house sessions
 * (docs/MEMBERSHIP_DESIGN.md). Two auth flavors:
 *   · identity endpoints send the VietFam identity token;
 *   · invite creation/revocation sends the ACTIVE HOUSE's Gramps token
 *     (only a family owner can mint invites — proved by that token).
 */

import { ensureFreshAccessToken, ensureFreshHouseToken } from '@/lib/auth/refresh'
import { getIdentity, storeIdentity, type Identity } from '@/lib/auth/identity'
import type { HouseSession } from '@/lib/auth/sessions'
import { t } from '@/lib/i18n'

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

export interface MemberInfo {
  membershipId: string
  /** Their Gramps username in this house — what a keeper's chi override is keyed by. */
  username: string
  displayName: string
  avatarUrl?: string | null
  /** The person record they claimed in this tree, if any. */
  personHandle?: string | null
  role: number
  joinedAt: string
  isMe: boolean
  /** The recovery key — the backend sends it to keepers only. */
  email?: string | null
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
  // 204 (revoke) has no body to parse.
  if (response.status === 204) return undefined as T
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
  person?: { handle: string; label: string } | null,
  expiresInDays: number | null = null
): Promise<InvitePreview> {
  const grampsToken = await ensureFreshAccessToken()
  return request<InvitePreview>(
    '/v1/invites',
    {
      method: 'POST',
      body: JSON.stringify({
        familyLabel,
        role,
        expiresInDays,
        personHandle: person?.handle ?? null,
        personLabel: person?.label ?? null,
      }),
    },
    grampsToken
  )
}

/** Owner-only: every invite ever minted for the active house, newest first. */
export async function listInvites(): Promise<InvitePreview[]> {
  const grampsToken = await ensureFreshAccessToken()
  return request<InvitePreview[]>('/v1/invites', {}, grampsToken)
}

/** Owner-only: close the door — the link stops working immediately. */
export async function revokeInvite(inviteId: string): Promise<void> {
  const grampsToken = await ensureFreshAccessToken()
  await request<void>(`/v1/invites/${inviteId}`, { method: 'DELETE' }, grampsToken)
}

/** `asPerson: false` declines a targeted invite's recognition — the link
 * named someone else; join as a plain member instead. */
export async function acceptInvite(
  inviteId: string,
  asPerson: boolean = true
): Promise<HouseSessionGrant> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  return request<HouseSessionGrant>(
    `/v1/invites/${inviteId}/accept`,
    { method: 'POST', body: JSON.stringify({ asPerson }) },
    identity.token
  )
}

// ── members ─────────────────────────────────────────────────────────────────

/** Everyone in the ACTIVE house. Any member may look; keepers also see emails. */
export async function listMembers(): Promise<MemberInfo[]> {
  const grampsToken = await ensureFreshAccessToken()
  return request<MemberInfo[]>('/v1/members', {}, grampsToken)
}

/**
 * Everyone in a SPECIFIC (possibly non-active) house, with that house's own
 * token — a family's page shows its faces even when you're only visiting.
 * Null on any failure: pre-membership houses (raw Gramps logins) have no
 * member rows, and a visited house that can't answer is "unknown", not an
 * error page.
 */
export async function listHouseMembers(house: HouseSession): Promise<MemberInfo[] | null> {
  if (!BASE_URL) return null
  try {
    const token = await ensureFreshHouseToken(house)
    if (!token) return null
    return await request<MemberInfo[]>('/v1/members', {}, token)
  } catch {
    return null
  }
}

/** Keeper-only: remove a member — their membership and family access go. */
export async function removeMember(membershipId: string): Promise<void> {
  const grampsToken = await ensureFreshAccessToken()
  await request<void>(`/v1/members/${membershipId}`, { method: 'DELETE' }, grampsToken)
}

/** Walk out of a family yourself. Blocked for the last keeper. */
export async function leaveFamily(membershipId: string): Promise<void> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  await request<void>(
    `/v1/me/memberships/${membershipId}`,
    { method: 'DELETE' },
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
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  return request<HouseSessionGrant>(
    `/v1/me/memberships/${membershipId}/session`,
    { method: 'POST' },
    identity.token
  )
}

/** Found a brand-new family: new tree, the founder as its keeper. */
export async function foundFamily(name: string): Promise<HouseSessionGrant> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  return request<HouseSessionGrant>(
    '/v1/families',
    { method: 'POST', body: JSON.stringify({ name }) },
    identity.token
  )
}

/**
 * Edit the account: display name and photo (how the family sees you — the
 * backend copies both into the profile row behind each membership), or email
 * (the login key — requires the current password). Stores the refreshed
 * identity. Pass `avatarUrl: ''` to remove the photo everywhere.
 */
export async function updateAccount(changes: {
  displayName?: string
  email?: string
  currentPassword?: string
  avatarUrl?: string
}): Promise<Identity> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  const fresh = await request<Identity>(
    '/v1/me/account',
    { method: 'PATCH', body: JSON.stringify(changes) },
    identity.token
  )
  storeIdentity(fresh)
  return fresh
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<Identity> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  const fresh = await request<Identity>(
    '/v1/auth/change-password',
    { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) },
    identity.token
  )
  storeIdentity(fresh)
  return fresh
}

/** Keeper-assisted recovery: owner mints a one-time reset code for a member. */
export async function createRecoveryCode(
  email: string
): Promise<{ code: string; email: string; expiresAt: string }> {
  const grampsToken = await ensureFreshAccessToken()
  return request<{ code: string; email: string; expiresAt: string }>(
    '/v1/auth/recovery',
    { method: 'POST', body: JSON.stringify({ email }) },
    grampsToken
  )
}

/** Burn a reset code; signs the account straight in. */
export async function resetPassword(code: string, newPassword: string): Promise<Identity> {
  const identity = await request<Identity>('/v1/auth/reset', {
    method: 'POST',
    body: JSON.stringify({ code, newPassword }),
  })
  storeIdentity(identity)
  return identity
}

export async function linkCurrentHouse(familyLabel: string): Promise<MembershipInfo> {
  const identity = getIdentity()
  if (!identity) throw new Error(t('Sign in to your VietFam account first'))
  const grampsToken = await ensureFreshAccessToken()
  if (!grampsToken) throw new Error(t('No active family session to link'))
  return request<MembershipInfo>(
    '/v1/me/link-current-house',
    {
      method: 'POST',
      body: JSON.stringify({ grampsAccessToken: grampsToken, familyLabel }),
    },
    identity.token
  )
}
