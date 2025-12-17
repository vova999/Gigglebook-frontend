/**
 * Event Zod Schemas
 * Validation schemas for Event objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  DateSchema,
  OptionalDateSchema,
  AttributeSchema,
  SourceRefSchema,
  NoteRefSchema,
  MediaRefSchema,
  PrivateSchema,
} from './common'

/**
 * Event Types
 */
export const EventTypeSchema = z.enum([
  'Birth',
  'Death',
  'Marriage',
  'Divorce',
  'Baptism',
  'Burial',
  'Cremation',
  'Adoption',
  'Graduation',
  'Retirement',
  'Census',
  'Occupation',
  'Residence',
  'Immigration',
  'Emigration',
  'Other',
])

/**
 * Full Event Schema (from API)
 */
export const EventSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Event'),
  type: z.string().min(1, 'Event type is required'),
  date: OptionalDateSchema,
  description: z.string().optional(),
  place: HandleSchema.optional(), // Place handle

  // Attachments
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  citation_list: z.array(SourceRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Create Event Schema (for POST requests)
 */
export const CreateEventSchema = z.object({
  type: z.string().min(1, 'Event type is required'),
  description: z.string().optional(),
  date: OptionalDateSchema,
  place: HandleSchema.optional(),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Update Event Schema (for PUT/PATCH requests)
 */
export const UpdateEventSchema = z.object({
  type: z.string().min(1).optional(),
  description: z.string().optional(),
  date: OptionalDateSchema,
  place: HandleSchema.optional().nullable(),
  private: PrivateSchema,
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
  citation_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Event Form Schema (for client-side forms)
 */
export const EventFormSchema = z.object({
  type: z.string().min(1, 'Event type is required'),
  description: z.string().optional(),
  date: z.string().optional(), // Simplified date input
  place: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Event Filter Schema
 */
export const EventFilterSchema = z.object({
  query: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
  year_min: z.number().int().optional(),
  year_max: z.number().int().optional(),
  has_place: z.boolean().optional(),
})

/**
 * Export types
 */
export type Event = z.infer<typeof EventSchema>
export type CreateEvent = z.infer<typeof CreateEventSchema>
export type UpdateEvent = z.infer<typeof UpdateEventSchema>
export type EventForm = z.infer<typeof EventFormSchema>
export type EventFilter = z.infer<typeof EventFilterSchema>
export type EventType = z.infer<typeof EventTypeSchema>
