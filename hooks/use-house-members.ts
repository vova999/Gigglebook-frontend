'use client'

/**
 * The member roster of one house — fetched with that house's OWN token, so
 * a family page can show its faces without switching the active context.
 * The header's face row and the members card share this one query.
 */

import { useQuery } from '@tanstack/react-query'
import { isMembershipAvailable, listHouseMembers, type MemberInfo } from '@/lib/api/social/membership'
import { getHouse } from '@/lib/auth/sessions'

export function useHouseMembers(houseId: string) {
  return useQuery<MemberInfo[] | null>({
    queryKey: ['members', houseId],
    queryFn: () => listHouseMembers(getHouse(houseId)!),
    staleTime: 5 * 60 * 1000,
    enabled: isMembershipAvailable() && Boolean(getHouse(houseId)),
  })
}
