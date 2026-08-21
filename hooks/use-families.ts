import { useApiQuery } from './use-api'
import { familiesApi } from '@/lib/api/families'
import type { Family } from '@/types/models'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all families
 */
export function useFamilies(params?: { page?: number; pageSize?: number }) {
  return useApiQuery<Family[]>({
    queryKey: ['families', params],
    queryFn: () => familiesApi.getFamilies(params),
  })
}

/**
 * Hook to fetch a single family by handle
 */
export function useFamily(handle: string, enabled = true) {
  return useApiQuery<Family>({
    queryKey: ['family', handle],
    queryFn: () => familiesApi.getFamily(handle),
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create a new family
 */
export function useCreateFamily() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Family>) => familiesApi.createFamily(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['families'] })
      toast.success(t('Family created successfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to create family'))
    },
  })
}

/**
 * Hook to update a family
 */
export function useUpdateFamily() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Family> }) =>
      familiesApi.updateFamily(handle, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['families'] })
      queryClient.invalidateQueries({ queryKey: ['family', variables.handle] })
      toast.success(t('Family updated successfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to update family'))
    },
  })
}

/**
 * Hook to delete a family
 */
export function useDeleteFamily() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => familiesApi.deleteFamily(handle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['families'] })
      toast.success(t('Family deleted successfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to delete family'))
    },
  })
}

/**
 * Hook to add a child to a family
 */
export function useAddChildToFamily() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, childHandle, relationship }: { handle: string; childHandle: string; relationship?: { frel?: string; mrel?: string } }) =>
      familiesApi.addChild(handle, childHandle, relationship),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['families'] })
      queryClient.invalidateQueries({ queryKey: ['family', variables.handle] })
      toast.success(t('Child added to family'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('Failed to add child'))
    },
  })
}
