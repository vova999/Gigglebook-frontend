/**
 * React Query hooks over the social API (mock or real — see lib/api/social).
 * Query keys are namespaced ['social', ...].
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getSocialApi } from '@/lib/api/social'
import type {
  FeedFilter,
  GioIncense,
  Post,
  PostCreateInput,
  ReactionKind,
  SocialProfile,
} from '@/types/social'
import { getActiveHouse, getHouse } from '@/lib/auth/sessions'
import { fetchHouseIncense, setHouseIncense } from '@/lib/api/social/house-gio'
import { applyReactionToggle } from '@/lib/api/social/reactions'
import { t } from '@/lib/i18n'

export function useFeed(filter: FeedFilter = 'all') {
  return useQuery({
    queryKey: ['social', 'feed', filter],
    queryFn: () => getSocialApi().getFeed({ filter }),
  })
}

/** A person's Memory Wall: memories anchored to them. */
export function usePersonMemories(personHandle: string) {
  return useQuery({
    queryKey: ['social', 'memories', personHandle],
    queryFn: () => getSocialApi().getFeed({ person: personHandle }),
    enabled: !!personHandle,
  })
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PostCreateInput) => getSocialApi().createPost(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
      queryClient.invalidateQueries({ queryKey: ['social', 'memories'] })
      toast.success(t('Written down.'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not save the post'))
    },
  })
}

export function useAddReply() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ postId, body }: { postId: string; body: string }) =>
      getSocialApi().addReply(postId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Could not send the reply'))
    },
  })
}

export interface ToggleReactionVars {
  subject: 'post' | 'reply'
  /** Always the containing post — it locates the card in every cache. */
  postId: string
  /** Set when subject is 'reply'; names the reply the network call targets. */
  replyId?: string
  kind: ReactionKind
  on: boolean
}

export function useToggleReaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ subject, postId, replyId, kind, on }: ToggleReactionVars) =>
      getSocialApi().toggleReaction(subject, subject === 'reply' ? replyId! : postId, kind, on),
    onMutate: async (vars) => {
      // Feed AND Memory Walls: the same post can sit in both caches.
      await queryClient.cancelQueries({ queryKey: ['social', 'feed'] })
      await queryClient.cancelQueries({ queryKey: ['social', 'memories'] })
      const snapshots = [
        ...queryClient.getQueriesData<Post[]>({ queryKey: ['social', 'feed'] }),
        ...queryClient.getQueriesData<Post[]>({ queryKey: ['social', 'memories'] }),
      ]
      const apply = (old: Post[] | undefined) => applyReactionToggle(old, vars)
      queryClient.setQueriesData<Post[]>({ queryKey: ['social', 'feed'] }, apply)
      queryClient.setQueriesData<Post[]>({ queryKey: ['social', 'memories'] }, apply)
      return { snapshots }
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
      queryClient.invalidateQueries({ queryKey: ['social', 'memories'] })
    },
  })
}

export function useMySocialProfile() {
  return useQuery({
    queryKey: ['social', 'me'],
    queryFn: () => getSocialApi().getMyProfile(),
    staleTime: 5 * 60 * 1000,
  })
}

export function usePresence() {
  return useQuery({
    queryKey: ['social', 'presence'],
    queryFn: () => getSocialApi().getPresence(),
    staleTime: 60 * 1000,
  })
}

export function useMentions() {
  return useQuery({
    queryKey: ['social', 'mentions'],
    queryFn: () => getSocialApi().getMentions(),
    staleTime: 60 * 1000,
  })
}

// Both take an empty handle when no remembrance is approaching — the altar
// still renders, with nothing to ask about — so neither fires until there is
// a real person to ask about.
export function useGioOfferings(personHandle: string, year: number) {
  return useQuery({
    queryKey: ['social', 'gio-offerings', personHandle, year],
    queryFn: () => getSocialApi().getGioOfferings(personHandle, year),
    enabled: Boolean(personHandle),
  })
}

export function useGioAttendees(personHandle: string, year: number) {
  return useQuery({
    queryKey: ['social', 'gio-attendees', personHandle, year],
    queryFn: () => getSocialApi().getGioAttendees(personHandle, year),
    enabled: Boolean(personHandle),
  })
}


/** A foreign house resolves with its own token; the active house (or design
 * mode) goes through the plain adapter — same rule for read and write. */
function incenseHouse(houseId: string | null | undefined) {
  const house = houseId ? getHouse(houseId) : null
  return house && house.id !== getActiveHouse()?.id ? house : null
}

export function useGioIncense(houseId: string | null, personHandle: string, year: number) {
  return useQuery({
    queryKey: ['social', 'gio-incense', houseId ?? 'active', personHandle, year],
    queryFn: () => {
      const house = incenseHouse(houseId)
      return house
        ? fetchHouseIncense(house, personHandle, year)
        : getSocialApi().getGioIncense(personHandle, year)
    },
    enabled: Boolean(personHandle),
  })
}

export function useLightIncense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      houseId,
      handle,
      year,
      lit,
    }: {
      houseId?: string | null
      handle: string
      year: number
      lit: boolean
    }) => {
      const house = incenseHouse(houseId)
      return house
        ? setHouseIncense(house, handle, year, lit)
        : getSocialApi().setGioIncense(handle, year, lit)
    },
    onMutate: async ({ houseId, handle, year, lit }) => {
      const key = ['social', 'gio-incense', houseId ?? 'active', handle, year]
      await queryClient.cancelQueries({ queryKey: key })
      const snapshot = queryClient.getQueryData<GioIncense>(key)
      const myProfile = queryClient.getQueryData<SocialProfile>(['social', 'me'])
      queryClient.setQueryData<GioIncense>(key, (old) => {
        if (!old || old.mine === lit) return old
        const others = old.profiles.filter((p) => !p.isMe)
        return {
          ...old,
          mine: lit,
          profiles: lit && myProfile ? [myProfile, ...others] : others,
        }
      })
      return { key, snapshot }
    },
    onError: (_error, _vars, context) => {
      if (context) queryClient.setQueryData(context.key, context.snapshot)
    },
    onSettled: (_data, _error, { houseId, handle, year }) => {
      queryClient.invalidateQueries({
        queryKey: ['social', 'gio-incense', houseId ?? 'active', handle, year],
      })
    },
  })
}


export function useNavCounts() {
  return useQuery({
    queryKey: ['social', 'nav-counts'],
    queryFn: () => getSocialApi().getNavCounts(),
    staleTime: 60 * 1000,
  })
}

export function useNotificationsSummary() {
  return useQuery({
    queryKey: ['social', 'notifications-summary'],
    queryFn: () => getSocialApi().getNotificationsSummary(),
    staleTime: 60 * 1000,
  })
}
