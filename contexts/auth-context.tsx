/**
 * Authentication Context
 * Manages user authentication state and permissions
 */

'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken, getPermissions, getTreeId, signOutEverywhere } from '@/lib/auth/tokens'
import { HOUSE_CHANGED_EVENT } from '@/lib/auth/sessions'
import { apiClient } from '@/lib/api/client'
import type { Permissions } from '@/types/api'

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  permissions: Permissions | null
  treeId: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  hasPermission: (permission: keyof Permissions) => boolean
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true) // Start as loading
  const [permissions, setPermissions] = React.useState<Permissions | null>(null)
  const [treeId, setTreeId] = React.useState<string | null>(null)

  // Check authentication status on mount and window focus
  React.useEffect(() => {
    const checkAuth = () => {
      const token = getAccessToken()
      setIsAuthenticated(!!token)

      if (token) {
        const perms = getPermissions()
        const tree = getTreeId()
        setPermissions(perms)
        setTreeId(tree)
      } else {
        setPermissions(null)
        setTreeId(null)
      }
      setIsLoading(false) // Done checking
    }

    checkAuth()

    // Listen for auth changes (login/logout and house switches)
    const handleStorageChange = () => checkAuth()
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('user:loggedout', handleStorageChange)
    window.addEventListener('user:loggedin', handleStorageChange)
    window.addEventListener(HOUSE_CHANGED_EVENT, handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('user:loggedout', handleStorageChange)
      window.removeEventListener('user:loggedin', handleStorageChange)
      window.removeEventListener(HOUSE_CHANGED_EVENT, handleStorageChange)
    }
  }, [])

  const login = React.useCallback(async (username: string, password: string) => {
    const result = await apiClient.login(username, password)

    if ('error' in result) {
      throw new Error(result.error)
    }

    // Update auth state
    const token = getAccessToken()
    setIsAuthenticated(!!token)

    if (token) {
      const perms = getPermissions()
      const tree = getTreeId()
      setPermissions(perms)
      setTreeId(tree)
    }

    // Fire login event
    window.dispatchEvent(new CustomEvent('user:loggedin', { bubbles: true, composed: true }))

    // Navigate to home
    router.push('/home')
  }, [router])

  const logout = React.useCallback(() => {
    // One act: every family session and the account identity. Anything less
    // leaves the account signed in, so /login greets you with the account
    // page and a second Sign out button — the two-step exit users hit.
    signOutEverywhere()
    setIsAuthenticated(false)
    setPermissions(null)
    setTreeId(null)
    router.push('/login')
  }, [router])

  // Keyed by `keyof Permissions`, not `string`: the raw Gramps names
  // ('EditObject', 'AddObject') are mapped away in `getPermissions()`, and
  // passing one here silently returned false — hiding Edit and Add buttons
  // from every role, keepers included. Let the type system say so.
  const hasPermission = React.useCallback(
    (permission: keyof Permissions) => {
      if (!permissions) return false
      return permissions[permission] === true
    },
    [permissions]
  )

  const value = {
    isAuthenticated,
    isLoading,
    permissions,
    treeId,
    login,
    logout,
    hasPermission,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

/**
 * Hook to check if user has a specific permission
 */
export function usePermission(permission: keyof Permissions) {
  const { hasPermission } = useAuth()
  return hasPermission(permission)
}

/**
 * Hook to require authentication
 * Redirects to login if not authenticated
 */
export function useRequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  React.useEffect(() => {
    // Only redirect if we're done loading AND not authenticated
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, router])

  return { isAuthenticated, isLoading }
}
