import { useApiQuery } from './use-api'
import { familiesApi } from '@/lib/api/families'
import type { Family } from '@/types/models'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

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
      toast.success('Family created successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create family')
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
      toast.success('Family updated successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update family')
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
      toast.success('Family deleted successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete family')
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
      toast.success('Child added to family')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to add child')
    },
  })
}
