import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getNotes, getNote, createNote, updateNote, deleteNote } from '@/lib/api/notes'
import type { Note } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all notes
 */
export function useNotes() {
  return useQuery({
    queryKey: ['notes'],
    queryFn: async () => {
      const result = await getNotes()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single note
 */
export function useNote(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['notes', handle],
    queryFn: async () => {
      const result = await getNote(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create note
 */
export function useCreateNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Note>) => createNote(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['notes'] })
        toast.success(t('Note created successfully'))
      } else {
        toast.error(result.error || t('Failed to create note'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create note'))
    },
  })
}

/**
 * Hook to update note
 */
export function useUpdateNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Note> }) =>
      updateNote(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['notes'] })
        queryClient.invalidateQueries({ queryKey: ['notes', variables.handle] })
        toast.success(t('Note updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update note'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update note'))
    },
  })
}

/**
 * Hook to delete note
 */
export function useDeleteNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deleteNote(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['notes'] })
        toast.success(t('Note deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete note'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete note'))
    },
  })
}
