import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getPlaces,
  getPlace,
  createPlace,
  updatePlace,
  deletePlace,
} from '@/lib/api/places'
import type { Place } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all places
 */
export function usePlaces() {
  return useQuery({
    queryKey: ['places'],
    queryFn: async () => {
      const result = await getPlaces()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single place
 */
export function usePlace(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['places', handle],
    queryFn: async () => {
      const result = await getPlace(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create place
 */
export function useCreatePlace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Place>) => createPlace(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['places'] })
        toast.success(t('Place created successfully'))
      } else {
        toast.error(result.error || t('Failed to create place'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create place'))
    },
  })
}

/**
 * Hook to update place
 */
export function useUpdatePlace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Place> }) =>
      updatePlace(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['places'] })
        queryClient.invalidateQueries({ queryKey: ['places', variables.handle] })
        toast.success(t('Place updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update place'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update place'))
    },
  })
}

/**
 * Hook to delete place
 */
export function useDeletePlace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deletePlace(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['places'] })
        toast.success(t('Place deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete place'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete place'))
    },
  })
}
