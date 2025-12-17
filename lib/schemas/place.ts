/**
 * Place Zod Schemas
 * Validation schemas for Place objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  CoordinatesSchema,
  UrlSchema,
  AttributeSchema,
  SourceRefSchema,
  NoteRefSchema,
  MediaRefSchema,
  PrivateSchema,
  OptionalDateSchema,
} from './common'

/**
 * Place Types
 */
export const PlaceTypeSchema = z.enum([
  'City',
  'Country',
  'State',
  'County',
  'Province',
  'Region',
  'Town',
  'Village',
  'Parish',
  'Borough',
  'Neighborhood',
  'Other',
])

/**
 * Place Name Schema
 */
export const PlaceNameSchema = z.object({
  _class: z.literal('PlaceName'),
  value: z.string().min(1, 'Place name is required'),
  lang: z.string().optional(),
  date: OptionalDateSchema,
})

/**
 * Place Reference Schema (enclosed by)
 */
export const PlaceRefSchema = z.object({
  _class: z.literal('PlaceRef'),
  ref: HandleSchema,
  date: OptionalDateSchema,
})

/**
 * Full Place Schema (from API)
 */
export const PlaceSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Place'),
  name: z.string().optional(),
  type: z.string().optional(),
  code: z.string().optional(), // Place code (e.g., postal code)

  // Coordinates
  lat: z.string().optional(),
  long: z.string().optional(),

  // Alternate names
  name_list: z.array(PlaceNameSchema).optional(),

  // Place hierarchy (enclosed by)
  placeref_list: z.array(PlaceRefSchema).optional(),

  // Attachments
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  citation_list: z.array(SourceRefSchema).optional(),
  urls: z.array(UrlSchema).optional(),
})

/**
 * Create Place Schema (for POST requests)
 */
export const CreatePlaceSchema = z.object({
  name: z.string().min(1, 'Place name is required'),
  type: z.string().optional(),
  code: z.string().optional(),
  lat: z.string().optional(),
  long: z.string().optional(),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  urls: z.array(UrlSchema).optional(),
})

/**
 * Update Place Schema (for PUT/PATCH requests)
 */
export const UpdatePlaceSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().optional(),
  code: z.string().optional(),
  lat: z.string().optional().nullable(),
  long: z.string().optional().nullable(),
  private: PrivateSchema,
  name_list: z.array(PlaceNameSchema).optional(),
  placeref_list: z.array(PlaceRefSchema).optional(),
  urls: z.array(UrlSchema).optional(),
  note_list: z.array(z.string()).optional(),
  citation_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Place Form Schema (for client-side forms)
 */
export const PlaceFormSchema = z.object({
  name: z.string().min(1, 'Place name is required'),
  type: z.string().optional(),
  code: z.string().optional(),
  lat: z.string().optional(),
  long: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Place Filter Schema
 */
export const PlaceFilterSchema = z.object({
  query: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
  has_coordinates: z.boolean().optional(),
})

/**
 * Export types
 */
export type Place = z.infer<typeof PlaceSchema>
export type CreatePlace = z.infer<typeof CreatePlaceSchema>
export type UpdatePlace = z.infer<typeof UpdatePlaceSchema>
export type PlaceForm = z.infer<typeof PlaceFormSchema>
export type PlaceFilter = z.infer<typeof PlaceFilterSchema>
export type PlaceType = z.infer<typeof PlaceTypeSchema>
export type PlaceName = z.infer<typeof PlaceNameSchema>
export type PlaceRef = z.infer<typeof PlaceRefSchema>
