/**
 * React Query hooks over the social API (mock or real — see lib/api/social).
 * Query keys are namespaced ['social', ...].
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getSocialApi } from '@/lib/api/social'
import type { FeedFilter, Post, PostCreateInput } from '@/types/social'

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
      toast.success('Written down.')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Could not save the post')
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
      toast.error(error.message || 'Could not send the reply')
    },
  })
}

export function useToggleHeart() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ postId, on }: { postId: string; on: boolean }) =>
      getSocialApi().toggleHeart(postId, on),
    onMutate: async ({ postId, on }) => {
      await queryClient.cancelQueries({ queryKey: ['social', 'feed'] })
      const snapshots = queryClient.getQueriesData<Post[]>({ queryKey: ['social', 'feed'] })
      queryClient.setQueriesData<Post[]>({ queryKey: ['social', 'feed'] }, (old) =>
        old?.map((post) =>
          post.id === postId && post.myHeart !== on
            ? { ...post, myHeart: on, hearts: post.hearts + (on ? 1 : -1) }
            : post
        )
      )
      return { snapshots }
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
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

export function useGioOfferings(personHandle: string, year: number) {
  return useQuery({
    queryKey: ['social', 'gio-offerings', personHandle, year],
    queryFn: () => getSocialApi().getGioOfferings(personHandle, year),
  })
}

export function useGioAttendees(personHandle: string, year: number) {
  return useQuery({
    queryKey: ['social', 'gio-attendees', personHandle, year],
    queryFn: () => getSocialApi().getGioAttendees(personHandle, year),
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
