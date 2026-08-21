import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getSources,
  getSource,
  createSource,
  updateSource,
  deleteSource,
} from '@/lib/api/sources'
import type { Source } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all sources
 */
export function useSources() {
  return useQuery({
    queryKey: ['sources'],
    queryFn: async () => {
      const result = await getSources()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single source
 */
export function useSource(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['sources', handle],
    queryFn: async () => {
      const result = await getSource(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create source
 */
export function useCreateSource() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Source>) => createSource(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['sources'] })
        toast.success(t('Source created successfully'))
      } else {
        toast.error(result.error || t('Failed to create source'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create source'))
    },
  })
}

/**
 * Hook to update source
 */
export function useUpdateSource() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Source> }) =>
      updateSource(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['sources'] })
        queryClient.invalidateQueries({ queryKey: ['sources', variables.handle] })
        toast.success(t('Source updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update source'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update source'))
    },
  })
}

/**
 * Hook to delete source
 */
export function useDeleteSource() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deleteSource(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['sources'] })
        toast.success(t('Source deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete source'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete source'))
    },
  })
}
