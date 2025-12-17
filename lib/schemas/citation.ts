/**
 * Citation Zod Schemas
 * Validation schemas for Citation objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  OptionalDateSchema,
  ConfidenceLevelSchema,
  AttributeSchema,
  NoteRefSchema,
  MediaRefSchema,
  PrivateSchema,
} from './common'

/**
 * Full Citation Schema (from API)
 */
export const CitationSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Citation'),
  source_handle: HandleSchema,
  page: z.string().optional(), // Page or location in source
  date: OptionalDateSchema,
  confidence: ConfidenceLevelSchema.default(2), // Default to "Normal"

  // Attachments
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Create Citation Schema (for POST requests)
 */
export const CreateCitationSchema = z.object({
  source_handle: HandleSchema,
  page: z.string().optional(),
  date: OptionalDateSchema,
  confidence: ConfidenceLevelSchema.default(2),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Update Citation Schema (for PUT/PATCH requests)
 */
export const UpdateCitationSchema = z.object({
  source_handle: HandleSchema.optional(),
  page: z.string().optional(),
  date: OptionalDateSchema,
  confidence: ConfidenceLevelSchema.optional(),
  private: PrivateSchema,
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Citation Form Schema (for client-side forms)
 */
export const CitationFormSchema = z.object({
  source_handle: z.string().min(1, 'Source is required'),
  page: z.string().optional(),
  date: z.string().optional(),
  confidence: z.number().int().min(0).max(4).default(2),
  private: z.boolean().optional().default(false),
})

/**
 * Citation Filter Schema
 */
export const CitationFilterSchema = z.object({
  query: z.string().optional(),
  source_handle: z.string().optional(),
  confidence: ConfidenceLevelSchema.optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
})

/**
 * Export types
 */
export type Citation = z.infer<typeof CitationSchema>
export type CreateCitation = z.infer<typeof CreateCitationSchema>
export type UpdateCitation = z.infer<typeof UpdateCitationSchema>
export type CitationForm = z.infer<typeof CitationFormSchema>
export type CitationFilter = z.infer<typeof CitationFilterSchema>
