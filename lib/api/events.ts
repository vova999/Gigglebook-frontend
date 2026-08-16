import { apiClient } from './client'
import { describeRecordedDate } from '@/lib/dates/fuzzy-date'
import type { Event } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * Event Type Constants
 */
export const EVENT_TYPES = [
  'Birth',
  'Death',
  'Marriage',
  'Divorce',
  'Baptism',
  'Burial',
  'Census',
  'Christening',
  'Cremation',
  'Graduation',
  'Immigration',
  'Occupation',
  'Residence',
  'Retirement',
  'Will',
  'Custom',
] as const

export type EventType = (typeof EVENT_TYPES)[number]

/**
 * Get all events
 */
export async function getEvents(): Promise<ApiResponse<Event[]> | ApiError> {
  return apiClient.get<Event[]>('/api/events/')
}

/**
 * Get single event by handle
 */
export async function getEvent(handle: string): Promise<ApiResponse<Event> | ApiError> {
  return apiClient.get<Event>(`/api/events/${handle}`)
}

/**
 * Create new event
 */
export async function createEvent(data: Partial<Event>): Promise<ApiResponse<Event> | ApiError> {
  return apiClient.post<Event>('/api/events/', data)
}

/**
 * Update event
 */
export async function updateEvent(
  handle: string,
  data: Partial<Event>
): Promise<ApiResponse<Event> | ApiError> {
  return apiClient.put<Event>(`/api/events/${handle}`, data)
}

/**
 * Delete event
 */
export async function deleteEvent(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete<void>(`/api/events/${handle}`)
}

/**
 * Format event date for display. `date.text` is only set when someone typed
 * a free-text date; dates written by the app's own forms carry a dateval,
 * so those are described from the parts.
 */
export function formatEventDate(event: Event): string {
  if (!event.date) return 'Unknown date'
  return event.date.text || describeRecordedDate(event.date) || 'Unknown date'
}

/**
 * Get event type label with icon
 */
export function getEventTypeInfo(type: string): { label: string; icon: string } {
  const typeMap: Record<string, { label: string; icon: string }> = {
    Birth: { label: 'Birth', icon: '🎂' },
    Death: { label: 'Death', icon: '⚰️' },
    Marriage: { label: 'Marriage', icon: '💍' },
    Divorce: { label: 'Divorce', icon: '💔' },
    Baptism: { label: 'Baptism', icon: '💦' },
    Burial: { label: 'Burial', icon: '⚱️' },
    Census: { label: 'Census', icon: '📊' },
    Christening: { label: 'Christening', icon: '✝️' },
    Cremation: { label: 'Cremation', icon: '🔥' },
    Graduation: { label: 'Graduation', icon: '🎓' },
    Immigration: { label: 'Immigration', icon: '🛳️' },
    Occupation: { label: 'Occupation', icon: '💼' },
    Residence: { label: 'Residence', icon: '🏠' },
    Retirement: { label: 'Retirement', icon: '🎯' },
    Will: { label: 'Will', icon: '📜' },
    Custom: { label: 'Custom', icon: '📅' },
  }
  return typeMap[type] || { label: type, icon: '📅' }
}
