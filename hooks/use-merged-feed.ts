'use client'

/**
 * The merged feed — every signed-in family's posts in ONE stream, newest
 * first, like a Facebook home. No switching required: each house is fetched
 * with its own token, and each post carries its house so interactions
 * (hearts, replies) go back to the right family with the right token.
 *
 * Houses that can't be reached are reported loudly, never silently dropped —
 * a feed with a missing family must not look complete.
 *
 * The per-house query keys ['merged-feed', houseId, filter] are shared with
 * the single-family page (useHouseFeed), so visiting a family page and the
 * merged Home read/write the same cache.
 */

import { useMemo } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  addHouseReply,
  createHousePost,
  fetchHouseFeed,
  mergePosts,
  toggleHouseReaction,
  type HousePost,
} from '@/lib/api/social/house-feed'
import { fetchHousePeopleNames } from '@/lib/home/merged-gio'
import { getActiveHouse, getHouse } from '@/lib/auth/sessions'
import { useHouses } from '@/hooks/use-houses'
import {
  useHandleNames,
  useHandlePortraits,
  useTaggablePeople,
  type TaggablePerson,
} from '@/hooks/use-home-data'
import type { FeedFilter, PostCreateInput } from '@/types/social'
import { applyReactionToggle } from '@/lib/api/social/reactions'
import type { ToggleReactionVars } from '@/hooks/use-social'
import type { Portrait } from '@/lib/people/portrait'
import type { UnreachableHouse } from '@/hooks/use-merged-gio'
import { t } from '@/lib/i18n'

const feedKey = (houseId: string, filter: FeedFilter) => ['merged-feed', houseId, filter]

export function useMergedFeed(filter: FeedFilter = 'all') {
  const { houses, activeId } = useHouses()

  const results = useQueries({
    queries: houses.map((house) => ({
      queryKey: feedKey(house.id, filter),
      queryFn: () => fetchHouseFeed(house, filter),
      staleTime: 60 * 1000,
      retry: 1,
    })),
  })

  // Fixed-size dependency: see the note in use-merged-gio.ts — one entry per
  // house means a spread array changes length as houses load or change.
  const signature = results.map((r) => `${r.status}:${r.dataUpdatedAt}`).join('|')

  return useMemo(() => {
    const lists: HousePost[][] = []
    const unreachable: UnreachableHouse[] = []
    let isLoading = false

    houses.forEach((house, index) => {
      const result = results[index]
      if (!result) return
      if (result.isLoading) {
        isLoading = true
        return
      }
      if (result.isError || !result.data) {
        unreachable.push({
          houseId: house.id,
          label: house.label,
          lastSyncedAt: house.lastSyncedAt,
        })
        return
      }
      lists.push(result.data)
    })

    return {
      posts: mergePosts(lists),
      unreachable,
      isLoading,
      multiHouse: houses.length > 1,
      activeId,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [houses, activeId, filter, signature])
}

/** One family's feed only (the family page). Shares the merged feed's cache. */
export function useHouseFeed(houseId: string, filter: FeedFilter = 'all') {
  const { houses } = useHouses()
  const house = houses.find((h) => h.id === houseId) ?? null

  const query = useQuery({
    queryKey: feedKey(houseId, filter),
    queryFn: () => fetchHouseFeed(house!, filter),
    staleTime: 60 * 1000,
    retry: 1,
    enabled: house !== null,
  })

  return { house, posts: query.data ?? [], isLoading: query.isLoading, isError: query.isError }
}

// ── interactions: always with the post's own house ─────────────────────────

function resolveHouse(houseId: string) {
  const house = getHouse(houseId) ?? getActiveHouse()
  if (!house) throw new Error('No family session')
  return house
}

/** One person's Memory Wall in a FOREIGN house, with that house's token.
 * (The active house reads the same wall via usePersonMemories.) */
export function useHouseWall(houseId: string | null, personHandle: string) {
  return useQuery({
    queryKey: ['house-memories', houseId, personHandle],
    queryFn: () => fetchHouseFeed(resolveHouse(houseId!), 'all', personHandle),
    enabled: Boolean(houseId && personHandle),
    staleTime: 60 * 1000,
  })
}

export function useHouseReply() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ houseId, postId, body }: { houseId: string; postId: string; body: string }) =>
      addHouseReply(resolveHouse(houseId), postId, body),
    onSuccess: (_reply, { houseId }) => {
      queryClient.invalidateQueries({ queryKey: ['merged-feed', houseId] })
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not send the reply'))
    },
  })
}

export interface HouseReactionVars extends ToggleReactionVars {
  houseId: string
}

export function useHouseReaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ houseId, subject, postId, replyId, kind, on }: HouseReactionVars) =>
      toggleHouseReaction(
        resolveHouse(houseId),
        subject,
        subject === 'reply' ? replyId! : postId,
        kind,
        on
      ),
    onMutate: async ({ houseId, ...vars }) => {
      await queryClient.cancelQueries({ queryKey: ['merged-feed', houseId] })
      const snapshots = queryClient.getQueriesData<HousePost[]>({
        queryKey: ['merged-feed', houseId],
      })
      queryClient.setQueriesData<HousePost[]>({ queryKey: ['merged-feed', houseId] }, (old) =>
        applyReactionToggle(old, vars)
      )
      return { snapshots }
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: (_data, _error, { houseId }) => {
      queryClient.invalidateQueries({ queryKey: ['merged-feed', houseId] })
    },
  })
}

export function useHousePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ houseId, input }: { houseId: string; input: PostCreateInput }) =>
      createHousePost(resolveHouse(houseId), input),
    onSuccess: (_post, { houseId }) => {
      queryClient.invalidateQueries({ queryKey: ['merged-feed', houseId] })
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
      queryClient.invalidateQueries({ queryKey: ['social', 'memories'] })
      toast.success(t('Written down.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not save the post'))
    },
  })
}

// ── cross-house person names ────────────────────────────────────────────────

/**
 * Resolve person handle → name within a given house. For the active house
 * this reads the existing people cache; for another house it fetches (and
 * caches) that house's names with its own token.
 */
export function useHouseNames(houseId?: string): (handle: string) => string {
  const { activeId } = useHouses()
  const activeNames = useHandleNames()
  const isForeign = Boolean(houseId) && houseId !== activeId

  const query = useQuery({
    queryKey: ['house-people-names', houseId],
    queryFn: () => fetchHousePeopleNames(getHouse(houseId!)!),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: isForeign && Boolean(houseId && getHouse(houseId)),
  })

  return useMemo(() => {
    if (!isForeign) return activeNames
    const map = new Map((query.data ?? []).map((p) => [p.handle, p.name]))
    return (handle: string) => map.get(handle) ?? t('Someone in the family')
  }, [isForeign, activeNames, query.data])
}

/**
 * Resolve person handle → photograph within a given house, on the same
 * cache useHouseNames reads.
 *
 * A member who has claimed their place wears the tree's picture of them.
 * That is the whole difference between a name printed above a post and an
 * account somebody actually holds — and it costs no upload, because the
 * photograph is already in the family record.
 */
export function useHousePortraits(houseId?: string): (handle?: string | null) => Portrait | null {
  const { activeId } = useHouses()
  const activePortraits = useHandlePortraits()
  const isForeign = Boolean(houseId) && houseId !== activeId

  const query = useQuery({
    queryKey: ['house-people-names', houseId],
    queryFn: () => fetchHousePeopleNames(getHouse(houseId!)!),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: isForeign && Boolean(houseId && getHouse(houseId)),
  })

  return useMemo(() => {
    if (!isForeign) return activePortraits
    const map = new Map((query.data ?? []).map((p) => [p.handle, p.portrait ?? null]))
    return (handle?: string | null) => (handle ? (map.get(handle) ?? null) : null)
  }, [isForeign, activePortraits, query.data])
}

/** Taggable people of the TARGET house (the composer's "who is this about?"). */
export function useHouseTaggablePeople(houseId?: string): {
  people: TaggablePerson[]
  isLoading: boolean
} {
  const { activeId } = useHouses()
  const active = useTaggablePeople()
  const isForeign = Boolean(houseId) && houseId !== activeId

  const query = useQuery({
    queryKey: ['house-people-names', houseId],
    queryFn: () => fetchHousePeopleNames(getHouse(houseId!)!),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: isForeign && Boolean(houseId && getHouse(houseId)),
  })

  if (!isForeign) return active
  return { people: query.data ?? [], isLoading: query.isLoading }
}
