/**
 * Note Zod Schemas
 * Validation schemas for Note objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  StyledTextSchema,
  PrivateSchema,
} from './common'

/**
 * Note Types
 */
export const NoteTypeSchema = z.enum([
  'General',
  'Research',
  'Transcript',
  'Person Note',
  'Attribute',
  'Address',
  'Association',
  'LDS',
  'Family Note',
  'Event Note',
  'Event Reference',
  'Source',
  'Source Reference',
  'Place',
  'Repository',
  'Repository Reference',
  'Media',
  'Media Reference',
  'Child Reference',
])

/**
 * Note Format.
 *
 * Gramps stores this as an INT and has exactly two: 0 flowed, 1
 * pre-formatted. These names are the form's own; converting happens at the
 * wire boundary (see the note edit page). Markdown used to be offered here
 * and there is nowhere to put it — a note saved as Markdown came back as
 * plain text — so the option is gone rather than quietly lying.
 */
export const NoteFormatSchema = z.enum([
  'plain', // → 0, flowed
  'styled', // → 1, pre-formatted
])

/**
 * Full Note Schema (from API)
 */
export const NoteSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Note'),
  type: z.string().default('General'),

  // Note content
  text: StyledTextSchema,

  // Format (if using string content)
  format: NoteFormatSchema.optional(),
})

/**
 * Create Note Schema (for POST requests)
 */
export const CreateNoteSchema = z.object({
  type: z.string().default('General'),
  text: z.string().min(1, 'Note text is required'),
  format: NoteFormatSchema.optional().default('plain'),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
})

/**
 * Update Note Schema (for PUT/PATCH requests)
 */
export const UpdateNoteSchema = z.object({
  type: z.string().optional(),
  text: z.string().min(1).optional(),
  format: NoteFormatSchema.optional(),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
})

/**
 * Note Form Schema (for client-side forms)
 */
export const NoteFormSchema = z.object({
  type: z.string().default('General'),
  text: z.string().min(1, 'Note text is required'),
  format: NoteFormatSchema.default('plain'),
  private: z.boolean().optional().default(false),
})

/**
 * Note Filter Schema
 */
export const NoteFilterSchema = z.object({
  query: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
})

/**
 * Export types
 */
export type Note = z.infer<typeof NoteSchema>
export type CreateNote = z.infer<typeof CreateNoteSchema>
export type UpdateNote = z.infer<typeof UpdateNoteSchema>
export type NoteForm = z.infer<typeof NoteFormSchema>
export type NoteFilter = z.infer<typeof NoteFilterSchema>
export type NoteType = z.infer<typeof NoteTypeSchema>
export type NoteFormat = z.infer<typeof NoteFormatSchema>
