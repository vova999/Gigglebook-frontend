import { useQuery } from '@tanstack/react-query'
import { usersApi } from '@/lib/api/users'
import { getTokenClaims } from '@/lib/auth/tokens'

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
 * Best display name we have: full_name → username → JWT sub → "You".
 */
export function useMyName(): string {
  const { data } = useOwnUser()
  if (data?.full_name) return data.full_name
  if (data?.name) return data.name
  if (typeof window !== 'undefined') {
    const sub = getTokenClaims()?.sub
    if (sub) return String(sub)
  }
  return 'You'
}
