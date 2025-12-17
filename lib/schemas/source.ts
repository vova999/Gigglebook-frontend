/**
 * Source Zod Schemas
 * Validation schemas for Source objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  AttributeSchema,
  NoteRefSchema,
  MediaRefSchema,
  PrivateSchema,
} from './common'

/**
 * Repository Reference Schema
 */
export const RepositoryRefSchema = z.object({
  _class: z.literal('RepoRef'),
  ref: HandleSchema,
  call_number: z.string().optional(),
  media_type: z.string().optional(),
  private: PrivateSchema,
  notes: z.array(NoteRefSchema).optional(),
})

/**
 * Full Source Schema (from API)
 */
export const SourceSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Source'),
  title: z.string().optional(),
  author: z.string().optional(),
  pubinfo: z.string().optional(), // Publication information
  abbrev: z.string().optional(), // Abbreviation

  // Repository references
  repositories: z.array(RepositoryRefSchema).optional(),

  // Attachments
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Create Source Schema (for POST requests)
 */
export const CreateSourceSchema = z.object({
  title: z.string().min(1, 'Source title is required'),
  author: z.string().optional(),
  pubinfo: z.string().optional(),
  abbrev: z.string().optional(),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Update Source Schema (for PUT/PATCH requests)
 */
export const UpdateSourceSchema = z.object({
  title: z.string().min(1).optional(),
  author: z.string().optional(),
  pubinfo: z.string().optional(),
  abbrev: z.string().optional(),
  private: PrivateSchema,
  repositories: z.array(RepositoryRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Source Form Schema (for client-side forms)
 */
export const SourceFormSchema = z.object({
  title: z.string().min(1, 'Source title is required'),
  author: z.string().optional(),
  pubinfo: z.string().optional(),
  abbrev: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Source Filter Schema
 */
export const SourceFilterSchema = z.object({
  query: z.string().optional(),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
})

/**
 * Export types
 */
export type Source = z.infer<typeof SourceSchema>
export type CreateSource = z.infer<typeof CreateSourceSchema>
export type UpdateSource = z.infer<typeof UpdateSourceSchema>
export type SourceForm = z.infer<typeof SourceFormSchema>
export type SourceFilter = z.infer<typeof SourceFilterSchema>
export type RepositoryRef = z.infer<typeof RepositoryRefSchema>
