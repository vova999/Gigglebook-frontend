import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { mediaApi } from '@/lib/api/media'
import type { Media } from '@/types/models'
import { toast } from 'sonner'

/**
 * Hook to fetch all media objects
 */
export function useMedia(params?: { page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ['media', params],
    queryFn: () => mediaApi.getMedia(params),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook to fetch single media object
 */
export function useMediaObject(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['media', handle],
    queryFn: () => mediaApi.getMediaObject(handle),
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to upload media
 */
export function useUploadMedia() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ file, metadata }: { file: File; metadata?: Partial<Media> }) =>
      mediaApi.uploadMedia(file, metadata),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media'] })
      toast.success('Media uploaded successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to upload media')
    },
  })
}

/**
 * Hook to update media object
 */
export function useUpdateMedia() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Media> }) =>
      mediaApi.updateMedia(handle, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['media'] })
      queryClient.invalidateQueries({ queryKey: ['media', variables.handle] })
      toast.success('Media updated successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update media')
    },
  })
}

/**
 * Hook to delete media object
 */
export function useDeleteMedia() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => mediaApi.deleteMedia(handle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media'] })
      toast.success('Media deleted successfully')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete media')
    },
  })
}
