import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRepositories,
  getRepository,
  createRepository,
  updateRepository,
  deleteRepository,
} from '@/lib/api/repositories'
import type { Repository } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all repositories
 */
export function useRepositories() {
  return useQuery({
    queryKey: ['repositories'],
    queryFn: async () => {
      const result = await getRepositories()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single repository
 */
export function useRepository(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['repositories', handle],
    queryFn: async () => {
      const result = await getRepository(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create repository
 */
export function useCreateRepository() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Repository>) => createRepository(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['repositories'] })
        toast.success(t('Repository created successfully'))
      } else {
        toast.error(result.error || t('Failed to create repository'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create repository'))
    },
  })
}

/**
 * Hook to update repository
 */
export function useUpdateRepository() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Repository> }) =>
      updateRepository(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['repositories'] })
        queryClient.invalidateQueries({ queryKey: ['repositories', variables.handle] })
        toast.success(t('Repository updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update repository'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update repository'))
    },
  })
}

/**
 * Hook to delete repository
 */
export function useDeleteRepository() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deleteRepository(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['repositories'] })
        toast.success(t('Repository deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete repository'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete repository'))
    },
  })
}
