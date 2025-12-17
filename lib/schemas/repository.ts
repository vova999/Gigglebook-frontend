/**
 * Repository Zod Schemas
 * Validation schemas for Repository objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  AddressSchema,
  UrlSchema,
  NoteRefSchema,
  PrivateSchema,
} from './common'

/**
 * Repository Types
 */
export const RepositoryTypeSchema = z.enum([
  'Library',
  'Cemetery',
  'Church',
  'Archive',
  'Album',
  'Web site',
  'Bookstore',
  'Collection',
  'Safe',
  'Other',
])

/**
 * Full Repository Schema (from API)
 */
export const RepositorySchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Repository'),
  name: z.string().optional(),
  type: z.string().optional(),

  // Addresses
  address_list: z.array(AddressSchema).optional(),

  // Contact info
  urls: z.array(UrlSchema).optional(),

  // Notes
  note_list: z.array(NoteRefSchema).optional(),
})

/**
 * Create Repository Schema (for POST requests)
 */
export const CreateRepositorySchema = z.object({
  name: z.string().min(1, 'Repository name is required'),
  type: z.string().optional(),
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),
  address_list: z.array(AddressSchema).optional(),
  urls: z.array(UrlSchema).optional(),
})

/**
 * Update Repository Schema (for PUT/PATCH requests)
 */
export const UpdateRepositorySchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().optional(),
  private: PrivateSchema,
  address_list: z.array(AddressSchema).optional(),
  urls: z.array(UrlSchema).optional(),
  note_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Repository Form Schema (for client-side forms)
 */
export const RepositoryFormSchema = z.object({
  name: z.string().min(1, 'Repository name is required'),
  type: z.string().optional(),
  private: z.boolean().optional().default(false),
})

/**
 * Repository Filter Schema
 */
export const RepositoryFilterSchema = z.object({
  query: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
})

/**
 * Export types
 */
export type Repository = z.infer<typeof RepositorySchema>
export type CreateRepository = z.infer<typeof CreateRepositorySchema>
export type UpdateRepository = z.infer<typeof UpdateRepositorySchema>
export type RepositoryForm = z.infer<typeof RepositoryFormSchema>
export type RepositoryFilter = z.infer<typeof RepositoryFilterSchema>
export type RepositoryType = z.infer<typeof RepositoryTypeSchema>
