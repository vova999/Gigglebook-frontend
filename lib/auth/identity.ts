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
}

export function clearIdentity(): void {
  localStorage.removeItem(KEY)
}
