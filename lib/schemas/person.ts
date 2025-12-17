/**
 * Person Zod Schemas
 * Validation schemas for Person objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  GenderSchema,
  DateSchema,
  OptionalDateSchema,
  UrlSchema,
  AttributeSchema,
  SourceRefSchema,
  NoteRefSchema,
  MediaRefSchema,
  PrivateSchema,
} from './common'

/**
 * Surname Schema
 */
export const SurnameSchema = z.object({
  _class: z.literal('Surname'),
  surname: z.string().min(1, 'Surname is required'),
  prefix: z.string().optional(),
  primary: z.boolean().optional(),
  origin_type: z.string().optional(),
  connector: z.string().optional(),
})

/**
 * Name Schema
 */
export const NameSchema = z.object({
  _class: z.literal('Name'),
  type: z.string().default('Birth Name'),
  value: z.string().optional(), // Display value
  first_name: z.string().optional(),
  surname_list: z.array(SurnameSchema).optional(),
  title: z.string().optional(),
  suffix: z.string().optional(),
  call: z.string().optional(),
  nick: z.string().optional(),
  famnick: z.string().optional(),
  group_as: z.string().optional(),
  sort_as: z.number().int().optional(),
  display_as: z.number().int().optional(),
  private: PrivateSchema,
  date: OptionalDateSchema,
  sources: z.array(SourceRefSchema).optional(),
  notes: z.array(NoteRefSchema).optional(),
})

/**
 * Event Reference Schema
 */
export const EventRefSchema = z.object({
  _class: z.literal('EventRef'),
  ref: z.string().min(1, 'Event reference is required'),
  role: z.string().optional(),
  private: PrivateSchema,
  attributes: z.array(AttributeSchema).optional(),
})

/**
 * Full Person Schema (from API)
 */
export const PersonSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Person'),

  // Primary name fields (from primary name object)
  name_given: z.string().optional(),
  name_surname: z.string().optional(),
  name_suffix: z.string().optional(),
  name_prefix: z.string().optional(),
  name_title: z.string().optional(),
  name_nick: z.string().optional(),
  name_call: z.string().optional(),
  name_famnick: z.string().optional(),

  gender: GenderSchema.optional(),

  // Quick event references
  birth: EventRefSchema.optional(),
  death: EventRefSchema.optional(),

  // Names
  names: z.array(NameSchema).optional(),
  alternate_names: z.array(NameSchema).optional(),

  // References to other objects
  event_ref_list: z.array(EventRefSchema).optional(),
  family_list: z.array(z.string()).optional(), // Handles to families as spouse
  parent_family_list: z.array(z.string()).optional(), // Handles to families as child
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  citation_list: z.array(SourceRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
  urls: z.array(UrlSchema).optional(),

  // Profile (extended person info with events)
  profile: z
    .object({
      name_given: z.string().optional(),
      name_surname: z.string().optional(),
      name_display: z.string().optional(),
      birth: z.any().optional(), // Full Event object
      death: z.any().optional(), // Full Event object
      sex: z.string().optional(),
    })
    .optional(),
})

/**
 * Create Person Schema (for POST requests)
 * Required fields for creating a new person
 */
export const CreatePersonSchema = z.object({
  // Basic name fields (required)
  name_given: z.string().min(1, 'Given name is required'),
  name_surname: z.string().min(1, 'Surname is required'),

  // Optional name fields
  name_prefix: z.string().optional(),
  name_suffix: z.string().optional(),
  name_title: z.string().optional(),
  name_nick: z.string().optional(),
  name_call: z.string().optional(),
  name_famnick: z.string().optional(),

  // Gender (optional, defaults to unknown)
  gender: GenderSchema.optional().default(0),

  // Optional fields
  private: PrivateSchema,
  tags: z.array(z.string()).optional(), // Tag names or handles

  // Birth/Death events (can be created inline or referenced)
  birth: z
    .object({
      date: OptionalDateSchema,
      place: z.string().optional(), // Place handle
      description: z.string().optional(),
    })
    .optional(),
  death: z
    .object({
      date: OptionalDateSchema,
      place: z.string().optional(), // Place handle
      description: z.string().optional(),
    })
    .optional(),

  // Additional data
  attribute_list: z.array(AttributeSchema).optional(),
  urls: z.array(UrlSchema).optional(),
  note_list: z.array(z.string()).optional(), // Note handles
})

/**
 * Update Person Schema (for PUT/PATCH requests)
 * All fields optional for updates
 */
export const UpdatePersonSchema = z.object({
  // Name fields
  name_given: z.string().min(1).optional(),
  name_surname: z.string().min(1).optional(),
  name_prefix: z.string().optional(),
  name_suffix: z.string().optional(),
  name_title: z.string().optional(),
  name_nick: z.string().optional(),
  name_call: z.string().optional(),
  name_famnick: z.string().optional(),

  // Gender
  gender: GenderSchema.optional(),

  // Privacy
  private: PrivateSchema,

  // Names (full name objects)
  names: z.array(NameSchema).optional(),
  alternate_names: z.array(NameSchema).optional(),

  // References
  event_ref_list: z.array(EventRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
  urls: z.array(UrlSchema).optional(),
  note_list: z.array(z.string()).optional(),
  citation_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Person Form Schema (for client-side forms)
 * Simplified schema for form validation
 */
export const PersonFormSchema = z.object({
  name_given: z.string().min(1, 'Given name is required'),
  name_surname: z.string().min(1, 'Surname is required'),
  name_prefix: z.string().optional(),
  name_suffix: z.string().optional(),
  name_title: z.string().optional(),
  name_nick: z.string().optional(),
  gender: GenderSchema.optional().default(0),
  private: z.boolean().optional().default(false),
})

/**
 * Person Search/Filter Schema
 */
export const PersonFilterSchema = z.object({
  query: z.string().optional(), // Search in names
  gender: GenderSchema.optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
  living: z.boolean().optional(), // Filter by living status
  birth_year_min: z.number().int().optional(),
  birth_year_max: z.number().int().optional(),
  death_year_min: z.number().int().optional(),
  death_year_max: z.number().int().optional(),
})

/**
 * Export types
 */
export type Person = z.infer<typeof PersonSchema>
export type CreatePerson = z.infer<typeof CreatePersonSchema>
export type UpdatePerson = z.infer<typeof UpdatePersonSchema>
export type PersonForm = z.infer<typeof PersonFormSchema>
export type PersonFilter = z.infer<typeof PersonFilterSchema>
export type Name = z.infer<typeof NameSchema>
export type Surname = z.infer<typeof SurnameSchema>
export type EventRef = z.infer<typeof EventRefSchema>
