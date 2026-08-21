import { useApiQuery } from './use-api'
import { peopleApi } from '@/lib/api/people'
import type { Person } from '@/types/models'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Fetch people. Omit `pageSize` to get everyone (what the pickers and the
 * client-filtered list want); pass it to fetch a single page — see
 * `peopleApi.getPeople`, which pairs it with `page` so the limit is real.
 */
export function usePeople(params?: { page?: number; pageSize?: number; sort?: string }) {
  const result = useApiQuery<{ data: Person[]; totalCount: number }>({
    queryKey: ['people', params],
    queryFn: () => peopleApi.getPeople(params),
  })

  return {
    data: result.data?.data || [],
    totalCount: result.data?.totalCount || 0,
    isLoading: result.isLoading,
    error: result.error
  }
}

/**
 * Hook to fetch a single person by handle
 */
export function usePerson(handle: string, options?: { profile?: boolean; enabled?: boolean }) {
  return useApiQuery<Person>({
    queryKey: ['person', handle, options],
    queryFn: () => peopleApi.getPerson(handle, options),
    enabled: options?.enabled !== false && !!handle,
  })
}

/**
 * Hook to fetch a person from a URL segment that may be either a handle or
 * a Gramps ID — see `peopleApi.resolvePerson`. Use this on routes, where we
 * don't control what the incoming link carried; use `usePerson` when the
 * handle is known to be a handle.
 */
export function usePersonRef(ref: string, options?: { profile?: boolean; enabled?: boolean }) {
  // `useQuery` directly, not `useApiQuery`: the latter's legacy overload
  // widens `data` to `Person | ApiResponse | ApiError`, and this hook feeds
  // an edit form that must read real fields off a real Person.
  return useQuery<Person>({
    queryKey: ['person-ref', ref, options],
    queryFn: () => peopleApi.resolvePerson(ref, options),
    enabled: options?.enabled !== false && !!ref,
    retry: false, // a miss here means "no such person", not a flaky network
  })
}

// Creating people lives in `lib/api/person-create.ts` (`createDetailedPerson`),
// not here: the API wants a full Person object (plus its events/places/note)
// in one `/api/objects/` transaction. The old hook posted flat `name_*`
// fields, which the server rejects.

/**
 * Hook to update a person
 */
export function useUpdatePerson() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Person> }) =>
      peopleApi.updatePerson(handle, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['person', variables.handle] })
      // The same person is also cached under whatever reference the URL
      // carried (handle or Gramps ID) — without this, saving and returning
      // to the profile shows the old name.
      queryClient.invalidateQueries({ queryKey: ['person-ref'] })
      toast.success(t('Person updated successfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to update person'))
    },
  })
}

/**
 * Hook to delete a person
 */
export function useDeletePerson() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => peopleApi.deletePerson(handle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['person-ref'] })
      toast.success(t('Person deleted successfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to delete person'))
    },
  })
}
