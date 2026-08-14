/**
 * Common Zod Schemas
 * Shared validation schemas for Gramps data types
 */

import { z } from 'zod'

/**
 * Handle - Gramps internal unique identifier
 */
export const HandleSchema = z.string().min(1, 'Handle is required')

/**
 * Gramps ID - User-visible unique identifier
 */
export const GrampsIdSchema = z.string().min(1, 'Gramps ID is required')

/**
 * Timestamp (change field)
 */
export const TimestampSchema = z.number().int().positive()

/**
 * Tag Schema
 */
export const TagSchema = z.object({
  _class: z.literal('Tag'),
  name: z.string().min(1, 'Tag name is required'),
  color: z.string().optional(),
  priority: z.number().int().optional(),
})

/**
 * Gramps Date Schema
 * Represents dates with quality, modifier, and calendar type
 */
export const DateSchema = z.object({
  _class: z.literal('Date'),
  calendar: z.number().int().min(0).max(6).default(0), // 0=Gregorian
  modifier: z.number().int().min(0).max(4).default(0), // 0=regular, 1=before, 2=after, 3=about, 4=range, 5=span, 6=text only
  quality: z.number().int().min(0).max(2).default(0), // 0=regular, 1=estimated, 2=calculated
  dateval: z.array(z.number().int()).min(0).max(8), // Date values [y,m,d] or [y1,m1,d1,y2,m2,d2] for ranges
  sortval: z.number().int(), // Sort value for date comparison
  text: z.string().optional(), // Text representation
})

/**
 * Optional Date Schema (for nullable dates)
 */
export const OptionalDateSchema = DateSchema.optional().nullable()

/**
 * URL Schema
 */
export const UrlSchema = z.object({
  _class: z.literal('Url'),
  type: z.string().default('Web'),
  path: z.string().url('Must be a valid URL').or(z.string().email('Must be a valid email')),
  desc: z.string().optional(),
  private: z.boolean().optional(),
})

/**
 * Attribute Schema
 */
export const AttributeSchema = z.object({
  _class: z.literal('Attribute'),
  type: z.string().min(1, 'Attribute type is required'),
  value: z.string().min(1, 'Attribute value is required'),
  private: z.boolean().optional(),
  sources: z.array(z.object({ _class: z.literal('SourceRef'), ref: z.string() })).optional(),
  notes: z.array(z.object({ _class: z.literal('NoteRef'), ref: z.string() })).optional(),
})

/**
 * Source Reference Schema
 */
export const SourceRefSchema = z.object({
  _class: z.literal('SourceRef'),
  ref: HandleSchema,
})

/**
 * Note Reference Schema
 */
export const NoteRefSchema = z.object({
  _class: z.literal('NoteRef'),
  ref: HandleSchema,
})

/**
 * Media Reference Schema
 */
export const MediaRefSchema = z.object({
  _class: z.literal('MediaRef'),
  ref: HandleSchema,
  rect: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(), // [x, y, width, height]
  role: z.string().optional(),
  attributes: z.array(AttributeSchema).optional(),
  citations: z.array(SourceRefSchema).optional(),
  notes: z.array(NoteRefSchema).optional(),
})

/**
 * Coordinates Schema (latitude and longitude)
 */
export const CoordinatesSchema = z.object({
  lat: z
    .string()
    .regex(/^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, 'Invalid latitude')
    .or(z.number().min(-90).max(90))
    .optional(),
  long: z
    .string()
    .regex(/^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, 'Invalid longitude')
    .or(z.number().min(-180).max(180))
    .optional(),
})

/**
 * Base Gramps Object Schema
 * All Gramps objects extend this
 */
export const BaseGrampsObjectSchema = z.object({
  gramps_id: GrampsIdSchema,
  handle: HandleSchema,
  change: TimestampSchema,
  private: z.boolean().optional(),
  tags: z.array(TagSchema).optional(),
})

/**
 * Gender Enum
 */
// Gramps' own codes — see lib/people/gender.ts.
export const GenderSchema = z.union([
  z.literal(0), // Female
  z.literal(1), // Male
  z.literal(2), // Unknown
  z.literal(3), // Other
])

/**
 * Confidence Level (for citations)
 */
export const ConfidenceLevelSchema = z.union([
  z.literal(0), // Very Low
  z.literal(1), // Low
  z.literal(2), // Normal
  z.literal(3), // High
  z.literal(4), // Very High
])

/**
 * Privacy Schema
 */
export const PrivateSchema = z.boolean().optional().default(false)

/**
 * Address Schema
 */
export const AddressSchema = z.object({
  _class: z.literal('Address'),
  street: z.string().optional(),
  locality: z.string().optional(),
  city: z.string().optional(),
  county: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  postal: z.string().optional(),
  phone: z.string().optional(),
  date: OptionalDateSchema,
  private: PrivateSchema,
  sources: z.array(SourceRefSchema).optional(),
  notes: z.array(NoteRefSchema).optional(),
})

/**
 * Styled Text Tag (for formatted notes)
 */
export const StyledTextTagSchema = z.object({
  _class: z.literal('StyledTextTag'),
  name: z.string(),
  value: z.string().optional(),
  ranges: z.array(z.tuple([z.number(), z.number()])),
})

/**
 * Styled Text Schema
 */
export const StyledTextSchema = z.object({
  _class: z.literal('StyledText'),
  string: z.string(),
  tags: z.array(StyledTextTagSchema).optional(),
})

/**
 * Pagination Parameters
 */
export const PaginationParamsSchema = z.object({
  page: z.number().int().positive().optional().default(1),
  pageSize: z.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
})

/**
 * Filter Parameters
 */
export const FilterParamsSchema = z.object({
  query: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
})

/**
 * Common export types
 */
export type Handle = z.infer<typeof HandleSchema>
export type GrampsId = z.infer<typeof GrampsIdSchema>
export type Tag = z.infer<typeof TagSchema>
export type GrampsDate = z.infer<typeof DateSchema>
export type Url = z.infer<typeof UrlSchema>
export type Attribute = z.infer<typeof AttributeSchema>
export type SourceRef = z.infer<typeof SourceRefSchema>
export type NoteRef = z.infer<typeof NoteRefSchema>
export type MediaRef = z.infer<typeof MediaRefSchema>
export type Coordinates = z.infer<typeof CoordinatesSchema>
export type BaseGrampsObject = z.infer<typeof BaseGrampsObjectSchema>
export type Gender = z.infer<typeof GenderSchema>
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>
export type Address = z.infer<typeof AddressSchema>
export type StyledText = z.infer<typeof StyledTextSchema>
export type PaginationParams = z.infer<typeof PaginationParamsSchema>
export type FilterParams = z.infer<typeof FilterParamsSchema>
