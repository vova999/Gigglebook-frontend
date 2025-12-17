import { apiClient } from './client'
import type { ApiResponse, ApiError } from '@/types/api'
import type { Note } from '@/types/models'

/**
 * Note types supported by Gramps
 */
export const NOTE_TYPES = [
  'General',
  'Research',
  'Transcript',
  'Citation',
  'Source text',
  'Person Note',
  'Family Note',
  'Event Note',
  'Place Note',
  'Media Note',
  'Repository Note',
  'Source Note',
  'To Do',
  'Link',
  'HTML code',
  'Report',
  'Unknown',
] as const

export type NoteType = (typeof NOTE_TYPES)[number]

/**
 * Get all notes
 */
export async function getNotes(): Promise<ApiResponse<Note[]> | ApiError> {
  return apiClient.get<Note[]>('/api/notes/')
}

/**
 * Get single note by handle
 */
export async function getNote(handle: string): Promise<ApiResponse<Note> | ApiError> {
  return apiClient.get<Note>(`/api/notes/${handle}`)
}

/**
 * Create new note
 */
export async function createNote(data: Partial<Note>): Promise<ApiResponse<Note> | ApiError> {
  return apiClient.post<Note>('/api/notes/', data)
}

/**
 * Update note
 */
export async function updateNote(
  handle: string,
  data: Partial<Note>
): Promise<ApiResponse<Note> | ApiError> {
  return apiClient.put<Note>(`/api/notes/${handle}`, data)
}

/**
 * Delete note
 */
export async function deleteNote(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete(`/api/notes/${handle}`)
}

/**
 * Get icon for note type
 */
export function getNoteIcon(type?: string): string {
  switch (type) {
    case 'General':
      return '📝'
    case 'Research':
      return '🔬'
    case 'Transcript':
      return '📄'
    case 'Citation':
      return '📖'
    case 'Source text':
      return '📚'
    case 'Person Note':
      return '👤'
    case 'Family Note':
      return '👨‍👩‍👧‍👦'
    case 'Event Note':
      return '📅'
    case 'Place Note':
      return '📍'
    case 'Media Note':
      return '🖼️'
    case 'Repository Note':
      return '🏛️'
    case 'Source Note':
      return '📚'
    case 'To Do':
      return '✅'
    case 'Link':
      return '🔗'
    case 'HTML code':
      return '💻'
    case 'Report':
      return '📊'
    case 'Unknown':
    default:
      return '📝'
  }
}

/**
 * Format note text for display (truncate if long)
 */
export function formatNotePreview(
  text: { string: string } | undefined,
  maxLength = 100
): string {
  if (!text?.string) return ''
  const textStr = text.string
  if (textStr.length <= maxLength) return textStr
  return textStr.substring(0, maxLength) + '...'
}
