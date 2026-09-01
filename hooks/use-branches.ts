'use client'

/**
 * Chi — the branch audiences of each house, and one chi's own room.
 *
 * Reads go per house with that house's token (listing, one chi, its feed);
 * writes go the same way, so founding or correcting a chi works from any
 * family page. The chi's feed lives UNDER the merged-feed key prefix on
 * purpose: writing a memory or reacting invalidates ['merged-feed', houseId]
 * already, and the chi's room refreshes with it.
 */

import { useMemo } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  clearBranchOverride,
  createBranch,
  deleteBranch,
  getHouseBranch,
  isChiAvailable,
  listHouseBranches,
  setBranchOverride,
  setBranchPeople,
  updateBranch,
  type BranchCreateInput,
  type BranchPatch,
} from '@/lib/api/social/branches'
import { fetchHouseFeed, type HousePost } from '@/lib/api/social/house-feed'
import { getActiveHouse, getHouse } from '@/lib/auth/sessions'
import { useHouses } from '@/hooks/use-houses'
import { buildAudienceOptions, type AudienceOption } from '@/lib/home/compose-audience'
import type { Branch, BranchDetail, BranchOverrideMode } from '@/types/social'
import { t } from '@/lib/i18n'

export const branchesKey = (houseId: string) => ['branches', houseId] as const
export const branchKey = (houseId: string, branchId: string) =>
  ['branch', houseId, branchId] as const
export const branchFeedKey = (houseId: string, branchId: string) =>
  ['merged-feed', houseId, 'branch', branchId] as const

function resolveHouse(houseId: string) {
  const house = getHouse(houseId) ?? getActiveHouse()
  if (!house) throw new Error(t('No family session'))
  return house
}

/** Every chi in one house — yours and the others by name. */
export function useHouseBranches(houseId?: string) {
  return useQuery<Branch[]>({
    queryKey: branchesKey(houseId ?? ''),
    queryFn: () => listHouseBranches(getHouse(houseId!)!),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    enabled: isChiAvailable() && Boolean(houseId && getHouse(houseId)),
  })
}

/** Everywhere you can write: each family, then the chi of it you belong to. */
export function useMyAudiences(): { options: AudienceOption[]; isLoading: boolean } {
  const { houses } = useHouses()
  const results = useQueries({
    queries: houses.map((house) => ({
      queryKey: branchesKey(house.id),
      queryFn: () => listHouseBranches(house),
      staleTime: 5 * 60 * 1000,
      retry: 1,
      enabled: isChiAvailable(),
    })),
  })
  // Fixed-size dependency — see the note in use-merged-gio.ts.
  const signature = results.map((r) => `${r.status}:${r.dataUpdatedAt}`).join('|')

  return useMemo(() => {
    const byHouse: Record<string, Branch[] | undefined> = {}
    let isLoading = false
    houses.forEach((house, index) => {
      const result = results[index]
      if (!result) return
      if (result.isLoading) isLoading = true
      byHouse[house.id] = result.data
    })
    return { options: buildAudienceOptions(houses, byHouse), isLoading }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [houses, signature])
}

/** The inside of one chi. 403 for outsiders — the page reads `isMember` off the list instead. */
export function useBranch(houseId?: string | null, branchId?: string | null, enabled = true) {
  return useQuery<BranchDetail>({
    queryKey: branchKey(houseId ?? '', branchId ?? ''),
    queryFn: () => getHouseBranch(getHouse(houseId!)!, branchId!),
    staleTime: 60 * 1000,
    retry: 1,
    enabled: enabled && isChiAvailable() && Boolean(houseId && branchId && getHouse(houseId)),
  })
}

/** One chi's memories only. */
export function useBranchFeed(houseId: string, branchId: string, enabled = true) {
  const { houses } = useHouses()
  const house = houses.find((h) => h.id === houseId) ?? null
  const query = useQuery<HousePost[]>({
    queryKey: branchFeedKey(houseId, branchId),
    queryFn: () => fetchHouseFeed(house!, { branch: branchId }),
    staleTime: 60 * 1000,
    retry: 1,
    enabled: enabled && house !== null && Boolean(branchId),
  })
  return {
    house,
    posts: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
  }
}

function useInvalidateChi() {
  const queryClient = useQueryClient()
  return (houseId: string, branchId?: string) => {
    queryClient.invalidateQueries({ queryKey: branchesKey(houseId) })
    if (branchId) queryClient.invalidateQueries({ queryKey: branchKey(houseId, branchId) })
    // Seats and overrides decide who sees what; names print on every card.
    queryClient.invalidateQueries({ queryKey: ['merged-feed', houseId] })
  }
}

export function useCreateBranch() {
  const invalidate = useInvalidateChi()
  return useMutation({
    mutationFn: ({ houseId, input }: { houseId: string; input: BranchCreateInput }) =>
      createBranch(resolveHouse(houseId), input),
    onSuccess: (_branch, { houseId }) => {
      invalidate(houseId)
      toast.success(t('The chi is founded.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not found the chi'))
    },
  })
}

export function useUpdateBranch() {
  const invalidate = useInvalidateChi()
  return useMutation({
    mutationFn: ({
      houseId,
      branchId,
      patch,
    }: {
      houseId: string
      branchId: string
      patch: BranchPatch
    }) => updateBranch(resolveHouse(houseId), branchId, patch),
    onSuccess: (_detail, { houseId, branchId }) => invalidate(houseId, branchId),
    onError: (error: Error) => {
      toast.error(error.message || t('Could not change the chi'))
    },
  })
}

export function useBranchPeople() {
  const invalidate = useInvalidateChi()
  return useMutation({
    mutationFn: ({
      houseId,
      branchId,
      personHandles,
    }: {
      houseId: string
      branchId: string
      personHandles: string[]
    }) => setBranchPeople(resolveHouse(houseId), branchId, personHandles),
    // The caller says what changed — it alone knows the before and after.
    onSuccess: (_detail, { houseId, branchId }) => invalidate(houseId, branchId),
    onError: (error: Error) => {
      toast.error(error.message || t('Could not re-read the tree'))
    },
  })
}

/** mode null clears the keeper's word — back to what the tree says. */
export function useBranchOverride() {
  const invalidate = useInvalidateChi()
  return useMutation({
    mutationFn: ({
      houseId,
      branchId,
      username,
      mode,
    }: {
      houseId: string
      branchId: string
      username: string
      mode: BranchOverrideMode | null
    }) =>
      mode === null
        ? clearBranchOverride(resolveHouse(houseId), branchId, username)
        : setBranchOverride(resolveHouse(houseId), branchId, username, mode),
    onSuccess: (_detail, { houseId, branchId }) => invalidate(houseId, branchId),
    onError: (error: Error) => {
      toast.error(error.message || t('Could not change who is in the chi'))
    },
  })
}

export function useDeleteBranch() {
  const invalidate = useInvalidateChi()
  return useMutation({
    mutationFn: ({ houseId, branchId }: { houseId: string; branchId: string }) =>
      deleteBranch(resolveHouse(houseId), branchId),
    onSuccess: (_void, { houseId }) => {
      invalidate(houseId)
      toast.success(t('The chi is gone.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not delete the chi'))
    },
  })
}
