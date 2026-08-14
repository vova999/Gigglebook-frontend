/**
 * The VietFam identity — the ONE account across all houses
 * (docs/MEMBERSHIP_DESIGN.md). Stored separately from house sessions:
 * losing it never logs you out of a house, and vice versa.
 */

export interface VietFamAccount {
  id: string
  email: string
  displayName: string
}

export interface Identity {
  token: string
  account: VietFamAccount
}

const KEY = 'vietfam_identity'

/**
 * Fired whenever the stored identity changes (sign-in, rename, sign-out) —
 * the identity twin of HOUSE_CHANGED_EVENT in lib/auth/sessions.ts. Without
 * it a rename in Settings writes localStorage with nobody listening, and the
 * app bar keeps the old name until a reload.
 */
export const IDENTITY_CHANGED_EVENT = 'identity:changed'

function announce(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(IDENTITY_CHANGED_EVENT))
}

export function getIdentity(): Identity | null {
  if (typeof window === 'undefined') return null
  try {
    const stored = localStorage.getItem(KEY)
    return stored ? (JSON.parse(stored) as Identity) : null
  } catch {
    return null
  }
}

export function storeIdentity(identity: Identity): void {
  localStorage.setItem(KEY, JSON.stringify(identity))
  announce()
}

export function clearIdentity(): void {
  localStorage.removeItem(KEY)
  announce()
}
