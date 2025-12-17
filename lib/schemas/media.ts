/**
 * Media Zod Schemas
 * Validation schemas for Media objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  OptionalDateSchema,
  AttributeSchema,
  NoteRefSchema,
  SourceRefSchema,
  PrivateSchema,
} from './common'

/**
 * MIME Type Schema
 */
export const MimeTypeSchema = z.string().regex(/^[a-z]+\/[a-z0-9\-\+\.]+$/i, 'Invalid MIME type')

/**
 * Full Media Schema (from API)
 */
export const MediaSchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Media'),
  path: z.string().optional(), // File path
  mime: MimeTypeSchema.optional(), // MIME type
  desc: z.string().optional(), // Description
  checksum: z.string().optional(), // File checksum
  date: OptionalDateSchema,

  // Attachments
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  citation_list: z.array(SourceRefSchema).optional(),
})

/**
 * Create Media Schema (for POST requests)
 * Note: File upload is handled separately, this is for metadata
 */
export const CreateMediaSchema = z.object({
  desc: z.string().optional(),
  date: OptionalDateSchema,
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  attribute_list: z.array(AttributeSchema).optional(),
})

/**
 * Update Media Schema (for PUT/PATCH requests)
 */
export const UpdateMediaSchema = z.object({
  desc: z.string().optional(),
  date: OptionalDateSchema,
  private: PrivateSchema,
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
  citation_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Media Upload Schema (for file upload form)
 */
export const MediaUploadSchema = z.object({
  file: z.instanceof(File, { message: 'File is required' }),
  desc: z.string().optional(),
  date: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Media Form Schema (for client-side forms - editing metadata)
 */
export const MediaFormSchema = z.object({
  desc: z.string().optional(),
  date: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Media Filter Schema
 */
export const MediaFilterSchema = z.object({
  query: z.string().optional(),
  mime_type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
  has_date: z.boolean().optional(),
})

/**
 * Export types
 */
export type Media = z.infer<typeof MediaSchema>
export type CreateMedia = z.infer<typeof CreateMediaSchema>
export type UpdateMedia = z.infer<typeof UpdateMediaSchema>
export type MediaUpload = z.infer<typeof MediaUploadSchema>
export type MediaForm = z.infer<typeof MediaFormSchema>
export type MediaFilter = z.infer<typeof MediaFilterSchema>
