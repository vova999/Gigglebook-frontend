import { apiClient } from './client'
import type { Place } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * Place Type Constants
 */
export const PLACE_TYPES = [
  'City',
  'County',
  'State',
  'Country',
  'Region',
  'Building',
  'Cemetery',
  'Hospital',
  'Church',
  'School',
  'Park',
  'Unknown',
] as const

export type PlaceType = (typeof PLACE_TYPES)[number]

/**
 * Get all places
 */
export async function getPlaces(): Promise<ApiResponse<Place[]> | ApiError> {
  return apiClient.get<Place[]>('/api/places/')
}

/**
 * Get single place by handle
 */
export async function getPlace(handle: string): Promise<ApiResponse<Place> | ApiError> {
  return apiClient.get<Place>(`/api/places/${handle}`)
}

/**
 * Create new place
 */
export async function createPlace(data: Partial<Place>): Promise<ApiResponse<Place> | ApiError> {
  return apiClient.post<Place>('/api/places/', data)
}

/**
 * Update place
 */
export async function updatePlace(
  handle: string,
  data: Partial<Place>
): Promise<ApiResponse<Place> | ApiError> {
  return apiClient.put<Place>(`/api/places/${handle}`, data)
}

/**
 * Delete place
 */
export async function deletePlace(handle: string): Promise<ApiResponse<void> | ApiError> {
  return apiClient.delete<void>(`/api/places/${handle}`)
}

/**
 * Parse coordinates from place
 * Returns [longitude, latitude] for MapLibre (GeoJSON format)
 */
export function parseCoordinates(place: Place): [number, number] | null {
  if (!place.lat || !place.long) return null

  const latitude = parseFloat(place.lat)
  const longitude = parseFloat(place.long)

  if (isNaN(latitude) || isNaN(longitude)) return null
  if (latitude < -90 || latitude > 90) return null
  if (longitude < -180 || longitude > 180) return null

  return [longitude, latitude] // MapLibre uses [lng, lat]
}

/**
 * Format coordinates for display
 */
export function formatCoordinates(place: Place): string {
  const coords = parseCoordinates(place)
  if (!coords) return 'No coordinates'

  const [lng, lat] = coords
  return `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`
}

/**
 * Check if place has valid coordinates
 */
export function hasCoordinates(place: Place): boolean {
  return parseCoordinates(place) !== null
}

/**
 * Get place type with icon
 */
export function getPlaceTypeInfo(type: string): { label: string; icon: string } {
  const typeMap: Record<string, { label: string; icon: string }> = {
    City: { label: 'City', icon: '🏙️' },
    County: { label: 'County', icon: '🗺️' },
    State: { label: 'State', icon: '🗾' },
    Country: { label: 'Country', icon: '🌍' },
    Region: { label: 'Region', icon: '🗺️' },
    Building: { label: 'Building', icon: '🏢' },
    Cemetery: { label: 'Cemetery', icon: '⚰️' },
    Hospital: { label: 'Hospital', icon: '🏥' },
    Church: { label: 'Church', icon: '⛪' },
    School: { label: 'School', icon: '🏫' },
    Park: { label: 'Park', icon: '🌳' },
    Unknown: { label: 'Unknown', icon: '📍' },
  }
  return typeMap[type] || { label: type, icon: '📍' }
}
