import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getCitations,
  getCitation,
  createCitation,
  updateCitation,
  deleteCitation,
} from '@/lib/api/citations'
import type { Citation } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all citations
 */
export function useCitations() {
  return useQuery({
    queryKey: ['citations'],
    queryFn: async () => {
      const result = await getCitations()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single citation
 */
export function useCitation(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['citations', handle],
    queryFn: async () => {
      const result = await getCitation(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create citation
 */
export function useCreateCitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Citation>) => createCitation(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['citations'] })
        toast.success(t('Citation created successfully'))
      } else {
        toast.error(result.error || t('Failed to create citation'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create citation'))
    },
  })
}

/**
 * Hook to update citation
 */
export function useUpdateCitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Citation> }) =>
      updateCitation(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['citations'] })
        queryClient.invalidateQueries({ queryKey: ['citations', variables.handle] })
        toast.success(t('Citation updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update citation'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update citation'))
    },
  })
}

/**
 * Hook to delete citation
 */
export function useDeleteCitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deleteCitation(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['citations'] })
        toast.success(t('Citation deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete citation'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete citation'))
    },
  })
}
