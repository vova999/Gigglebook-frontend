'use client'

/**
 * Identity in the ACTIVE family: who am I in this tree, who is everyone
 * else, and the keeper's placement queue.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  claimPerson,
  getRoster,
  isIdentityAvailable,
  listPlacementRequests,
  releaseClaim,
  requestPlacement,
  resolvePlacementRequest,
  type PlacementInput,
} from '@/lib/api/social/identity-claims'
import { useMySocialProfile } from '@/hooks/use-social'
import type { SocialProfile } from '@/types/social'
import { t } from '@/lib/i18n'

/** The family roster; `claimOf(handle)` answers "who is this person record?". */
export function useRoster() {
  const query = useQuery({
    queryKey: ['social', 'roster'],
    queryFn: getRoster,
    staleTime: 60 * 1000,
    enabled: isIdentityAvailable(),
  })
  const claimOf = (personHandle: string): SocialProfile | null =>
    query.data?.find((p) => p.personHandle === personHandle) ?? null
  return { ...query, claimOf }
}

/** My claim in the active family (undefined while loading, null if none). */
export function useMyClaim() {
  const { data, isLoading } = useMySocialProfile()
  return { myProfile: data ?? null, myPersonHandle: data?.personHandle ?? null, isLoading }
}

function useInvalidateIdentity() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['social', 'roster'] })
    queryClient.invalidateQueries({ queryKey: ['social', 'me'] })
    // A claim is a seat: which chi you are in, and so which memories you
    // see, can change with it.
    queryClient.invalidateQueries({ queryKey: ['branches'] })
    queryClient.invalidateQueries({ queryKey: ['merged-feed'] })
  }
}

export function useClaimPerson() {
  const invalidate = useInvalidateIdentity()
  return useMutation({
    mutationFn: (personHandle: string | null) => claimPerson(personHandle),
    onSuccess: (_data, personHandle) => {
      invalidate()
      toast.success(personHandle ? t('This is you now.') : t('Claim released.'))
    },
    onError: (error: Error) => {
      // The named-holder rejection surfaces as-is: "already claimed by X".
      toast.error(error.message || t('Could not claim this record'))
    },
  })
}

export function useReleaseClaim() {
  const invalidate = useInvalidateIdentity()
  return useMutation({
    mutationFn: (profileId: string) => releaseClaim(profileId),
    onSuccess: () => {
      invalidate()
      toast.success(t('Claim released.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not release the claim'))
    },
  })
}

// ── placements ──────────────────────────────────────────────────────────────

export function useRequestPlacement() {
  return useMutation({
    mutationFn: (input: PlacementInput) => requestPlacement(input),
    onSuccess: () => {
      toast.success(t('Sent to the keeper of this tree.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not send the request'))
    },
  })
}

/** Keeper-only queue; pass enabled=false for non-owners. */
export function usePlacementQueue(enabled: boolean) {
  return useQuery({
    queryKey: ['social', 'placements'],
    queryFn: listPlacementRequests,
    staleTime: 60 * 1000,
    enabled: enabled && isIdentityAvailable(),
  })
}

export function useResolvePlacement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'done' | 'dismissed' }) =>
      resolvePlacementRequest(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social', 'placements'] })
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not update the request'))
    },
  })
}
