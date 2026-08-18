import { apiClient } from './client'
import { grampsUpdatePayload } from './gramps-write'
import type { Place, PlaceName } from '@/types/models'
import type { ApiResponse, ApiError } from '@/types/api'

/**
 * The place types Gramps ships, largest to smallest — the same set the
 * reference client sizes its map zoom by (gramps-web GrampsjsObject.js).
 *
 * This list used to hold twelve entries invented here, missing Province,
 * Town, Village and others that real trees are full of: such a place showed
 * an EMPTY type selector, so touching anything else on the form could only
 * downgrade its type. Gramps also accepts custom type strings, so treat this
 * as the offered set, not the allowed one — see `placeTypeOptions`.
 */
export const PLACE_TYPES = [
  'Country',
  'State',
  'Province',
  'Region',
  'Department',
  'County',
  'Parish',
  'District',
  'Borough',
  'Municipality',
  'City',
  'Town',
  'Locality',
  'Village',
  'Neighborhood',
  'Hamlet',
  'Street',
  'Farm',
  'Building',
  'Number',
  'Cemetery',
  'Church',
  'Hospital',
  'School',
  'Park',
  'Unknown',
] as const

export type PlaceType = (typeof PLACE_TYPES)[number]

/**
 * The types to offer for a place that currently has `current`.
 *
 * A tree imported from desktop Gramps can carry any custom type string. It
 * has to appear in the list or the selector renders blank and silently
 * rewrites the type the moment the form is saved.
 */
export function placeTypeOptions(current?: string): string[] {
  const types: string[] = [...PLACE_TYPES]
  if (current && !types.includes(current)) return [current, ...types]
  return types
}

/**
 * Get all places.
 *
 * Narrowed to the fields the app reads from the LIST — full rows drag along
 * placeref_list, citations, media and notes, which pushed a ~1300-place tree
 * to ~900 KB per fetch. Consumers today: the places index (gramps_id, name,
 * title, place_type, lat, long, code), the place picker (handle, name,
 * title, place_type) and the vital-events labels (handle, name, title).
 * Reading a single place (`getPlace`) stays complete.
 */
export async function getPlaces(): Promise<ApiResponse<Place[]> | ApiError> {
  return apiClient.get<Place[]>(
    '/api/places/?keys=handle,gramps_id,name,title,place_type,lat,long,code'
  )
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
 * The display name of a place, however the API spelled it.
 *
 * `Place.name` is a PlaceName OBJECT (`{value, lang, date}`), not the string
 * the pages assumed — rendering it directly threw "Objects are not valid as a
 * React child", which the production build reports only as "Application error:
 * a client-side exception has occurred". Bare strings are still accepted
 * because hand-written and older rows do carry one.
 */
export function placeLabel(place: Place): string {
  const name = place.name as unknown
  if (typeof name === 'string' && name) return name
  if (name && typeof name === 'object' && 'value' in name) {
    const value = (name as { value?: string }).value
    if (value) return value
  }
  return place.title || place.gramps_id
}

/**
 * The place WITH its enclosing hierarchy — "Madison, WI, USA", not "Madison".
 *
 * `title` is the full designation desktop Gramps maintains, and it is what
 * tells eight counties named Madison apart: a picker labelled by bare name
 * shows eight identical rows and invites a ninth. App-created places carry
 * no title (this frontend writes only a PlaceName), so the bare name stands
 * in for them.
 */
export function placeTitle(place: Place): string {
  const title = typeof place.title === 'string' ? place.title.trim() : ''
  return title || placeLabel(place)
}

/**
 * The type of a place. Gramps spells the field `place_type`; a Place has no
 * `type` at all, so every `place.type` test silently read undefined and the
 * type never rendered, filtered, or saved.
 *
 * Like `name`, the field has two spellings in the wild: a bare string, and a
 * PlaceType OBJECT (`{_class, string}`) — the reference client reads
 * `place_type?.string || place_type` for exactly that reason
 * (gramps-web/src/components/GrampsjsPlace.js). Handing the object form
 * straight to React is the "Objects are not valid as a React child" crash
 * again, so unwrap it here rather than at each of the call sites.
 */
export function placeType(place: Place): string {
  const type = place.place_type as unknown
  if (typeof type === 'string') return type
  if (type && typeof type === 'object' && 'string' in type) {
    const value = (type as { string?: string }).string
    if (value) return value
  }
  return ''
}

/**
 * The place's RECORDED name, with none of `placeLabel`'s display fallbacks.
 *
 * Editing needs this and reading needs `placeLabel`: `title` and `gramps_id`
 * are fine things to show for a place whose PlaceName is empty, but writing
 * one of them back as the name invents data the tree never had.
 */
export function placeNameValue(place: Place): string {
  const name = place.name as unknown
  if (typeof name === 'string') return name
  if (name && typeof name === 'object' && 'value' in name) {
    return (name as { value?: string }).value ?? ''
  }
  return ''
}

/** The name shape the API accepts on write — see `POST /api/places/`. */
export function toPlaceName(value: string): { _class: 'PlaceName'; value: string } {
  return { _class: 'PlaceName', value: value.trim() }
}

/**
 * The place's existing PlaceName with its `value` replaced.
 *
 * `toPlaceName` builds a name out of nothing, which is what CREATING a place
 * needs and the wrong thing when editing one: a recorded PlaceName also
 * carries `lang` and `date`, and replacing the object wholesale drops them.
 * Verified against the live API — a place whose name was `lang: "en"` came
 * back `lang: ""` after a save that only meant to change a coordinate.
 */
export function withPlaceName(place: Place, value: string): PlaceName {
  const existing = place.name
  const base = existing && typeof existing === 'object' ? existing : {}
  return { ...base, _class: 'PlaceName', value: value.trim() }
}

/**
 * The body for `PUT /api/places/{handle}`, given the place as fetched and the
 * fields being changed — see `grampsUpdatePayload` for why the whole object
 * has to go back.
 */
export function placeUpdatePayload(place: Place, edits: Partial<Place>): Partial<Place> {
  return grampsUpdatePayload(place, 'Place', edits)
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
