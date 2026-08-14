'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { usersApi } from '@/lib/api/users'
import { getTokenClaims } from '@/lib/auth/tokens'
import { getIdentity, IDENTITY_CHANGED_EVENT, type Identity } from '@/lib/auth/identity'
import { useMySocialProfile } from '@/hooks/use-social'
import { resolveMyName } from '@/lib/identity/my-name'

/**
 * The logged-in user's Gramps Web profile (name, full_name, email).
 */
export function useOwnUser() {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: usersApi.getOwnUser,
    staleTime: Infinity,
    retry: 1,
  })
}

/**
 * The VietFam account stored on this device, kept live across renames and
 * sign-outs. Read on mount (not during render) to avoid a hydration
 * mismatch — the same pattern the settings page uses.
 */
export function useIdentity(): Identity | null {
  const [identity, setIdentity] = useState<Identity | null>(null)

  useEffect(() => {
    const sync = () => setIdentity(getIdentity())
    sync()
    window.addEventListener(IDENTITY_CHANGED_EVENT, sync)
    window.addEventListener('user:loggedout', sync)
    return () => {
      window.removeEventListener(IDENTITY_CHANGED_EVENT, sync)
      window.removeEventListener('user:loggedout', sync)
    }
  }, [])

  return identity
}

/**
 * What to call the signed-in person — see lib/identity/my-name.ts for why
 * the account name wins. Null when every source is a machine id; callers
 * drop the name rather than greeting a UUID.
 */
export function useMyName(): string | null {
  const identity = useIdentity()
  const { data: profile } = useMySocialProfile()
  const { data: grampsUser } = useOwnUser()

  return resolveMyName({
    accountName: identity?.account.displayName,
    profileName: profile?.displayName,
    grampsFullName: grampsUser?.full_name,
    grampsUsername: grampsUser?.name,
    sub: typeof window !== 'undefined' ? getTokenClaims()?.sub : null,
  })
}
