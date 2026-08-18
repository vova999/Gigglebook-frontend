import { jwtDecode } from 'jwt-decode'
import { STORAGE_KEYS } from '@/lib/constants'
import { clearIdentity } from '@/lib/auth/identity'
import {
  clearAllHouses,
  getActiveHouse,
  removeHouse,
  upsertHouseFromLogin,
  type HouseSession,
} from '@/lib/auth/sessions'
import type { TokenClaims } from '@/types/api'

/**
 * Store authentication tokens from a login. Backed by the per-house session
 * store: the (server, tree) pair this token belongs to is created or updated
 * and becomes the active house (see lib/auth/sessions.ts).
 */
export function storeAuthTokens(accessToken: string, refreshToken?: string): void {
  try {
    jwtDecode<TokenClaims>(accessToken) // validate before storing
    upsertHouseFromLogin(accessToken, refreshToken ?? null)
  } catch (error) {
    console.error('Error storing tokens:', error)
    throw error
  }
}

/**
 * Get access token (of the active house)
 */
export function getAccessToken(): string | null {
  return getActiveHouse()?.accessToken ?? null
}

/**
 * Get refresh token (of the active house)
 */
export function getRefreshToken(): string | null {
  return getActiveHouse()?.refreshToken ?? null
}

/**
 * Check if access token is expired
 */
export function isTokenExpired(token?: string): boolean {
  const accessToken = token || getAccessToken()
  if (!accessToken) return true

  try {
    const decoded = jwtDecode<TokenClaims>(accessToken)
    const now = Date.now()
    const expiresAt = decoded.exp * 1000

    // Consider token expired if it expires within 1 minute
    return expiresAt - now < 60000
  } catch {
    return true
  }
}

/**
 * Is this house a session, or just leftover storage?
 *
 * Live means a credential remains that COULD still work: an unexpired access
 * token, or a refresh token to mint a new one. A bare expired access token
 * with nothing to renew it is not a session — but `!!getAccessToken()` counted
 * it as one, so the guard in (main)/layout.tsx kept the whole app rendered
 * around dead credentials while every query 401'd behind it.
 *
 * Deliberately NOT "the last refresh succeeded". A refresh that fails because
 * the device is offline leaves a perfectly good session behind it, and signing
 * that person out would be a worse bug than the one this fixes. Definitive
 * rejection is refresh.ts's job: it signs the house out on 401/403, and this
 * then reports the empty store honestly.
 */
export function isSessionLive(house: HouseSession | null): boolean {
  if (!house) return false
  return !isTokenExpired(house.accessToken) || !!house.refreshToken
}

/**
 * Decode JWT token and get claims
 */
export function getTokenClaims(): TokenClaims | null {
  const accessToken = getAccessToken()
  if (!accessToken) return null

  try {
    return jwtDecode<TokenClaims>(accessToken)
  } catch {
    return null
  }
}

/**
 * Get tree ID from token
 */
export function getTreeId(): string | null {
  const claims = getTokenClaims()
  return claims?.tree || null
}

/**
 * Get permissions array from token (raw format from gramps-web)
 */
export function getPermissionsRaw(): string[] | null {
  const claims = getTokenClaims()
  return claims?.permissions || null
}

/**
 * Get permissions object from token (mapped to Next.js format)
 */
export function getPermissions(): { canAdd: boolean; canEdit: boolean; canViewPrivate: boolean; canManageUsers: boolean; canUseChat: boolean; canUpgradeTree: boolean } | null {
  const rawPermissions = getPermissionsRaw()
  if (!rawPermissions) return null

  // Map gramps-web permission strings to Next.js permission object (matches appStateUpdatePermissions)
  return {
    canAdd: rawPermissions.includes('AddObject'),
    canEdit: rawPermissions.includes('EditObject'),
    canViewPrivate: rawPermissions.includes('ViewPrivate'),
    canManageUsers: rawPermissions.includes('EditOtherUser'),
    canUseChat: rawPermissions.includes('UseChat'),
    canUpgradeTree: rawPermissions.includes('UpgradeSchema'),
  }
}

/**
 * Clear ALL sessions (every house) — the nuclear sign-out.
 */
export function clearAuthTokens(): void {
  clearAllHouses()
  localStorage.removeItem(STORAGE_KEYS.ID_TOKEN)
}

/**
 * Fire logout event
 */
export function fireLogoutEvent(): void {
  window.dispatchEvent(new CustomEvent('user:loggedout', { bubbles: true, composed: true }))
}

/**
 * Sign out of the ACTIVE house only. If other houses remain, the next one
 * becomes active (the caller decides where to navigate). Returns true when
 * another house took over, false when no sessions are left.
 */
export function logout(): boolean {
  const active = getActiveHouse()
  const next = active ? removeHouse(active.id) : null
  fireLogoutEvent()
  return next !== null
}

/**
 * Sign out of VietFam on this device: every family session AND the account
 * identity, in one act.
 *
 * This is what "Sign out" means to a person. Signing in opens every family
 * at once (`openAllFamilies`), so families are no longer something you enter
 * one at a time — closing one and leaving the account signed in stranded the
 * user on the account page and made them press Sign out a second time.
 * `logout()` above stays the house-level primitive for a dead refresh token.
 */
export function signOutEverywhere(): void {
  clearAuthTokens()
  clearIdentity()
  fireLogoutEvent()
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  const accessToken = getAccessToken()
  return accessToken !== null && !isTokenExpired(accessToken)
}

/**
 * Settings Management (matches gramps-web)
 */

export interface AppSettings {
  lang?: string
  theme?: string
  serverLang?: string
  [key: string]: any
}

export interface TreeSettings {
  homePerson?: string
  [key: string]: any
}

/**
 * Get global settings from localStorage
 */
export function getSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

/**
 * Get tree-specific settings from localStorage
 */
export function getTreeSettings(treeId?: string): TreeSettings {
  try {
    const id = treeId || getTreeId()
    if (!id) return {}

    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS_TREE)
    if (!stored) return {}

    const allTreeSettings = JSON.parse(stored)
    return allTreeSettings[id] || {}
  } catch {
    return {}
  }
}

/**
 * Update global settings (matches gramps-web updateSettings)
 */
export function updateSettings(settings: AppSettings): void {
  try {
    const current = getSettings()
    const updated = { ...current, ...settings }
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated))

    // Fire settings changed event
    window.dispatchEvent(new CustomEvent('settings:changed', { bubbles: true, composed: true }))
  } catch (error) {
    console.error('Error updating settings:', error)
  }
}

/**
 * Update tree-specific settings (matches gramps-web updateSettings with tree=true)
 */
export function updateTreeSettings(settings: TreeSettings, treeId?: string): void {
  try {
    const id = treeId || getTreeId()
    if (!id) return

    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS_TREE)
    const allTreeSettings = stored ? JSON.parse(stored) : {}

    allTreeSettings[id] = { ...allTreeSettings[id], ...settings }
    localStorage.setItem(STORAGE_KEYS.SETTINGS_TREE, JSON.stringify(allTreeSettings))

    // Fire settings changed event
    window.dispatchEvent(new CustomEvent('settings:changed', { bubbles: true, composed: true }))
  } catch (error) {
    console.error('Error updating tree settings:', error)
  }
}

/**
 * Get home person (from tree settings)
 */
export function getHomePerson(): string | null {
  const treeSettings = getTreeSettings()
  return treeSettings.homePerson || null
}

/**
 * Set home person (in tree settings)
 */
export function setHomePerson(grampsId: string): void {
  updateTreeSettings({ homePerson: grampsId })
}
