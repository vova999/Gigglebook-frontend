import { apiClient } from './client'
import { fuzzyDateFromGramps, fuzzyDateToGramps } from '@/lib/dates/fuzzy-date'
import type { Citation } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * Confidence Level Constants
 */
export const CONFIDENCE_LEVELS = [
  { value: 0, label: 'Very Low', color: 'destructive' },
  { value: 1, label: 'Low', color: 'secondary' },
  { value: 2, label: 'Normal', color: 'default' },
  { value: 3, label: 'High', color: 'default' },
  { value: 4, label: 'Very High', color: 'default' },
] as const

/**
 * Get all citations
 */
export async function getCitations(): Promise<ApiResponse<Citation[]> | ApiError> {
  return apiClient.get<Citation[]>('/api/citations/')
}

/**
 * Get single citation by handle
 */
export async function getCitation(handle: string): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.get<Citation>(`/api/citations/${handle}`)
}

/**
 * Create new citation
 */
export async function createCitation(
  data: Partial<Citation>
): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.post<Citation>('/api/citations/', data)
}

/**
 * Update citation
 */
export async function updateCitation(
  handle: string,
  data: Partial<Citation>
): Promise<ApiResponse<Citation> | ApiError> {
  return apiClient.put<Citation>(`/api/citations/${handle}`, data)
}

/**
 * Delete citation
 */
export async function deleteCitation(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete<void>(`/api/citations/${handle}`)
}

/**
 * The recorded date as the plain `YYYY-MM-DD` the citation form's field
 * spells, or '' for a date it cannot: a range, a span, "about 1855", a
 * text-only date, another calendar. Those seed the field empty so the form
 * offers to replace them rather than showing something it would flatten.
 *
 * The field used to show `dateval.join('-')`, which is "25-6-1855-false" —
 * day first, with Gramps' slash flag on the end.
 */
export function citationDateText(citation: Citation): string {
  const recorded = fuzzyDateFromGramps(citation.date)
  if (recorded.kind !== 'simple' || recorded.value.modifier !== 0) return ''
  const { year, month, day } = recorded.value
  const parts = [year.padStart(4, '0')]
  if (month) parts.push(month.padStart(2, '0'))
  if (month && day) parts.push(day.padStart(2, '0'))
  return parts.join('-')
}

/** `YYYY`, `YYYY-MM` or `YYYY-MM-DD` as a Gramps date; nothing when it holds no year. */
export function citationDate(text: string): Citation['date'] {
  const [year = '', month = '', day = ''] = text.trim().split('-')
  // `dateval`'s fourth entry is Gramps' slash flag, a boolean the local `Date`
  // type spells as a number.
  return fuzzyDateToGramps({ year, month, day, modifier: 0 }) as Citation['date']
}
