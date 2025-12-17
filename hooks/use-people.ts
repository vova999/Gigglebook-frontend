import { useApiQuery } from './use-api'
import { peopleApi } from '@/lib/api/people'
import type { Person } from '@/types/models'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

/**
 * Hook to fetch all people
 */
export function usePeople(params?: { page?: number; pageSize?: number; query?: string; sort?: string }) {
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
 * Hook to create a new person
 */
export function useCreatePerson() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Person>) => peopleApi.createPerson(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      toast.success('Person created successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create person')
    },
  })
}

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
      toast.success('Person updated successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update person')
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
      toast.success('Person deleted successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete person')
    },
  })
}
