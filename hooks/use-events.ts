import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
} from '@/lib/api/events'
import type { Event } from '@/types/models'
import { toast } from 'sonner'
import { t } from '@/lib/i18n'

/**
 * Hook to fetch all events
 */
export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const result = await getEvents()
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
  })
}

/**
 * Hook to fetch single event
 */
export function useEvent(handle: string, enabled = true) {
  return useQuery({
    queryKey: ['events', handle],
    queryFn: async () => {
      const result = await getEvent(handle)
      if ('error' in result) {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: enabled && !!handle,
  })
}

/**
 * Hook to create event
 */
export function useCreateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Partial<Event>) => createEvent(data),
    onSuccess: (result) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['events'] })
        toast.success(t('Event created successfully'))
      } else {
        toast.error(result.error || t('Failed to create event'))
      }
    },
    onError: () => {
      toast.error(t('Failed to create event'))
    },
  })
}

/**
 * Hook to update event
 */
export function useUpdateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ handle, data }: { handle: string; data: Partial<Event> }) =>
      updateEvent(handle, data),
    onSuccess: (result, variables) => {
      if ('data' in result) {
        queryClient.invalidateQueries({ queryKey: ['events'] })
        queryClient.invalidateQueries({ queryKey: ['events', variables.handle] })
        toast.success(t('Event updated successfully'))
      } else {
        toast.error(result.error || t('Failed to update event'))
      }
    },
    onError: () => {
      toast.error(t('Failed to update event'))
    },
  })
}

/**
 * Hook to delete event
 */
export function useDeleteEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (handle: string) => deleteEvent(handle),
    onSuccess: (result) => {
      if ('data' in result || !('error' in result)) {
        queryClient.invalidateQueries({ queryKey: ['events'] })
        toast.success(t('Event deleted successfully'))
      } else {
        toast.error(result.error || t('Failed to delete event'))
      }
    },
    onError: () => {
      toast.error(t('Failed to delete event'))
    },
  })
}
