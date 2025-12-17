/**
 * Family Zod Schemas
 * Validation schemas for Family objects and operations
 */

import { z } from 'zod'
import {
  BaseGrampsObjectSchema,
  HandleSchema,
  SourceRefSchema,
  NoteRefSchema,
  MediaRefSchema,
  AttributeSchema,
  PrivateSchema,
} from './common'
import { EventRefSchema } from './person'

/**
 * Child Reference Schema
 */
export const ChildRefSchema = z.object({
  _class: z.literal('ChildRef'),
  ref: HandleSchema,
  frel: z.string().optional(), // Father relationship type
  mrel: z.string().optional(), // Mother relationship type
  private: PrivateSchema,
  sources: z.array(SourceRefSchema).optional(),
  notes: z.array(NoteRefSchema).optional(),
})

/**
 * Relationship Types
 */
export const RelationshipTypeSchema = z.enum([
  'Married',
  'Unmarried',
  'Civil Union',
  'Unknown',
  'Other',
])

/**
 * Parent-Child Relationship Types
 */
export const ParentRelTypeSchema = z.enum([
  'Birth',
  'Adopted',
  'Stepchild',
  'Sponsored',
  'Foster',
  'Unknown',
  'None',
])

/**
 * Full Family Schema (from API)
 */
export const FamilySchema = BaseGrampsObjectSchema.extend({
  _class: z.literal('Family'),

  // Parents
  father_handle: HandleSchema.optional(),
  mother_handle: HandleSchema.optional(),

  // Relationship
  relationship: z.string().optional().default('Married'),

  // Children
  child_ref_list: z.array(ChildRefSchema).optional(),

  // Events (marriage, divorce, etc.)
  event_ref_list: z.array(EventRefSchema).optional(),

  // Attachments
  media_list: z.array(MediaRefSchema).optional(),
  note_list: z.array(NoteRefSchema).optional(),
  citation_list: z.array(SourceRefSchema).optional(),
  attribute_list: z.array(AttributeSchema).optional(),

  // LDS Ordinances (optional)
  lds_sealing: z.any().optional(),
})

/**
 * Create Family Schema (for POST requests)
 */
export const CreateFamilySchema = z.object({
  // At least one parent should be provided
  father_handle: HandleSchema.optional(),
  mother_handle: HandleSchema.optional(),

  // Relationship type
  relationship: z.string().optional().default('Married'),

  // Optional fields
  private: PrivateSchema,
  tags: z.array(z.string()).optional(),

  // Events (marriage, divorce, etc.)
  marriage: z
    .object({
      date: z.any().optional(),
      place: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),
  divorce: z
    .object({
      date: z.any().optional(),
      place: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),

  // Children (can be added immediately)
  children: z
    .array(
      z.object({
        ref: HandleSchema,
        frel: ParentRelTypeSchema.optional().default('Birth'),
        mrel: ParentRelTypeSchema.optional().default('Birth'),
      })
    )
    .optional(),

  // Additional data
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
})
  .refine((data) => data.father_handle || data.mother_handle, {
    message: 'At least one parent (father or mother) must be specified',
    path: ['father_handle'],
  })

/**
 * Update Family Schema (for PUT/PATCH requests)
 */
export const UpdateFamilySchema = z.object({
  // Parents
  father_handle: HandleSchema.optional().nullable(),
  mother_handle: HandleSchema.optional().nullable(),

  // Relationship
  relationship: z.string().optional(),

  // Privacy
  private: PrivateSchema,

  // Children
  child_ref_list: z.array(ChildRefSchema).optional(),

  // Events
  event_ref_list: z.array(EventRefSchema).optional(),

  // Attachments
  attribute_list: z.array(AttributeSchema).optional(),
  note_list: z.array(z.string()).optional(),
  citation_list: z.array(z.string()).optional(),
  media_list: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
})

/**
 * Family Form Schema (for client-side forms)
 */
export const FamilyFormSchema = z
  .object({
    father_handle: z.string().optional(),
    mother_handle: z.string().optional(),
    relationship: z.string().default('Married'),
    private: z.boolean().optional().default(false),
  })
  .refine((data) => data.father_handle || data.mother_handle, {
    message: 'Please select at least one parent',
    path: ['father_handle'],
  })

/**
 * Add Child to Family Schema
 */
export const AddChildSchema = z.object({
  child_handle: HandleSchema,
  frel: ParentRelTypeSchema.optional().default('Birth'),
  mrel: ParentRelTypeSchema.optional().default('Birth'),
  private: PrivateSchema,
})

/**
 * Family Search/Filter Schema
 */
export const FamilyFilterSchema = z.object({
  query: z.string().optional(),
  relationship: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
  has_children: z.boolean().optional(),
  has_events: z.boolean().optional(),
})

/**
 * Export types
 */
export type Family = z.infer<typeof FamilySchema>
export type CreateFamily = z.infer<typeof CreateFamilySchema>
export type UpdateFamily = z.infer<typeof UpdateFamilySchema>
export type FamilyForm = z.infer<typeof FamilyFormSchema>
export type FamilyFilter = z.infer<typeof FamilyFilterSchema>
export type ChildRef = z.infer<typeof ChildRefSchema>
export type AddChild = z.infer<typeof AddChildSchema>
export type RelationshipType = z.infer<typeof RelationshipTypeSchema>
export type ParentRelType = z.infer<typeof ParentRelTypeSchema>
