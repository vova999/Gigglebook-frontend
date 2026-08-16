/**
 * Gramps Data Models TypeScript Definitions
 */

/**
 * Base Types
 */

export interface GrampsObject {
  gramps_id: string
  handle: string
  change: number
  private?: boolean
  tags?: Tag[]
}

export interface Tag {
  _class: 'Tag'
  handle?: string
  name: string
  color?: string
  priority?: number
}

export interface Date {
  _class: 'Date'
  calendar: number
  modifier: number
  quality: number
  /**
   * `[day, month, year, slash]` — day FIRST, and the fourth entry is a
   * BOOLEAN, not a number (a live event comes back as `[8, 9, 1930, false]`).
   * Ranges and spans carry eight entries, two quadruples. Read it with
   * `extractYMD` and write it with `fuzzyDateToGramps` rather than indexing:
   * the year is at index 2, and code that assumed index 0 was reading the day.
   */
  dateval: (number | boolean)[]
  sortval: number
  text?: string
}

export interface Url {
  _class: 'Url'
  type: string
  path: string
  desc?: string
  private?: boolean
}

export interface Attribute {
  _class: 'Attribute'
  type: string
  value: string
  private?: boolean
  sources?: SourceRef[]
  notes?: NoteRef[]
}

export interface Citation {
  _class: 'Citation'
  handle: string
  gramps_id: string
  date?: Date
  page?: string
  confidence: number
  source_handle: string
  private?: boolean
  notes?: NoteRef[]
  attributes?: Attribute[]
}

export interface SourceRef {
  _class: 'SourceRef'
  ref: string
}

export interface NoteRef {
  _class: 'NoteRef'
  ref: string
}

export interface MediaRef {
  _class: 'MediaRef'
  ref: string
  rect?: [number, number, number, number]
  role?: string
  attributes?: Attribute[]
  citations?: SourceRef[]
  notes?: NoteRef[]
}

/**
 * Person
 */

export interface Person extends GrampsObject {
  _class: 'Person'
  name_given?: string
  name_surname?: string
  name_suffix?: string
  name_prefix?: string
  name_title?: string
  name_nick?: string
  name_call?: string
  name_famnick?: string
  gender?: number
  birth?: EventRef
  death?: EventRef
  names?: Name[]
  alternate_names?: Name[]
  event_ref_list?: EventRef[]
  family_list?: string[]
  parent_family_list?: string[]
  media_list?: MediaRef[]
  // On the wire these are bare handle lists, not ref objects.
  note_list?: string[]
  tag_list?: string[]
  citation_list?: SourceRef[]
  attribute_list?: Attribute[]
  urls?: Url[]
  profile?: PersonProfile
  // Fields from API response
  primary_name?: any
  birth_ref_index?: number
  death_ref_index?: number
  lds_ord_list?: any[]
  person_ref_list?: any[]
  address_list?: any[]
}

export interface PersonProfile {
  name_given?: string
  name_surname?: string
  name_display?: string
  birth?: Event
  death?: Event
  sex?: string
}

export interface Name {
  _class: 'Name'
  type: string
  value: string
  first_name?: string
  surname_list?: Surname[]
  title?: string
  suffix?: string
  call?: string
  nick?: string
  famnick?: string
  group_as?: string
  sort_as?: number
  display_as?: number
  private?: boolean
  date?: Date
  sources?: SourceRef[]
  notes?: NoteRef[]
}

export interface Surname {
  _class: 'Surname'
  surname: string
  prefix?: string
  primary?: boolean
  origin_type?: string
  connector?: string
}

/**
 * Family
 */

export interface Family extends GrampsObject {
  _class: 'Family'
  father_handle?: string
  mother_handle?: string
  relationship?: string
  child_ref_list?: ChildRef[]
  event_ref_list?: EventRef[]
  media_list?: MediaRef[]
  note_list?: NoteRef[]
  citation_list?: SourceRef[]
  attribute_list?: Attribute[]
}

export interface ChildRef {
  _class: 'ChildRef'
  ref: string
  frel?: string
  mrel?: string
  private?: boolean
  sources?: SourceRef[]
  notes?: NoteRef[]
}

/**
 * Event
 */

export interface Event extends GrampsObject {
  _class: 'Event'
  type: string
  date?: Date
  description?: string
  place?: string
  media_list?: MediaRef[]
  note_list?: NoteRef[]
  citation_list?: SourceRef[]
  attribute_list?: Attribute[]
}

export interface EventRef {
  _class: 'EventRef'
  ref: string
  role?: string
  private?: boolean
  attributes?: Attribute[]
}

/**
 * Place
 */

export interface Place extends GrampsObject {
  _class: 'Place'
  /**
   * The API serialises this as a PlaceName object (`{value, lang, date}`);
   * older rows may carry a bare string. Read it with `placeLabel()` — rendering
   * it directly crashes React with "Objects are not valid as a React child".
   */
  name?: PlaceName | string
  /**
   * Gramps spells the type `place_type`. There is no `type` field on a Place.
   * Like `name` it has two spellings — a bare string, or a PlaceType object.
   * Read it with `placeType()`.
   */
  place_type?: PlaceTypeValue | string
  /** Pre-formatted full name, e.g. "PA, USA". */
  title?: string
  code?: string
  placeref_list?: PlaceRef[]
  name_list?: PlaceName[]
  lat?: string
  long?: string
  media_list?: MediaRef[]
  note_list?: NoteRef[]
  citation_list?: SourceRef[]
  urls?: Url[]
}

export interface PlaceRef {
  _class: 'PlaceRef'
  ref: string
  date?: Date
}

export interface PlaceName {
  _class: 'PlaceName'
  value: string
  lang?: string
  date?: Date
}

/** The object spelling of `Place.place_type` — read it with `placeType()`. */
export interface PlaceTypeValue {
  _class: 'PlaceType'
  string: string
}

/**
 * Source
 */

export interface Source extends GrampsObject {
  _class: 'Source'
  title?: string
  author?: string
  pubinfo?: string
  abbrev?: string
  repositories?: RepositoryRef[]
  media_list?: MediaRef[]
  note_list?: NoteRef[]
  attribute_list?: Attribute[]
}

export interface RepositoryRef {
  _class: 'RepoRef'
  ref: string
  call_number?: string
  media_type?: string
  private?: boolean
  notes?: NoteRef[]
}

/**
 * Repository
 */

export interface Repository extends GrampsObject {
  _class: 'Repository'
  name?: string
  type?: string
  address_list?: Address[]
  urls?: Url[]
  note_list?: NoteRef[]
}

export interface Address {
  _class: 'Address'
  street?: string
  locality?: string
  city?: string
  county?: string
  state?: string
  country?: string
  postal?: string
  phone?: string
  date?: Date
  private?: boolean
  sources?: SourceRef[]
  notes?: NoteRef[]
}

/**
 * Note
 */

export interface Note extends GrampsObject {
  _class: 'Note'
  type: string
  text: {
    _class: 'StyledText'
    string: string
    tags?: StyledTextTag[]
  }
  format?: number
}

export interface StyledTextTag {
  _class: 'StyledTextTag'
  name: string
  value: string
  ranges: [number, number][]
}

/**
 * Media
 */

export interface Media extends GrampsObject {
  _class: 'Media'
  path?: string
  mime?: string
  desc?: string
  date?: Date
  note_list?: NoteRef[]
  citation_list?: SourceRef[]
  attribute_list?: Attribute[]
}

/**
 * Task (Custom Gramps Web feature)
 */

export interface Task extends Omit<GrampsObject, 'tags'> {
  _class: 'Task'
  name?: string
  description?: string
  status?: 'open' | 'in_progress' | 'done'
  priority?: number
  assigned_to?: string[]
  due_date?: Date
  task_tags?: Tag[]
  tag_list?: string[]
}

/**
 * Blog Post (Note-based)
 */

export interface BlogPost {
  handle: string
  gramps_id: string
  title: string
  text: string
  date?: Date
  author?: string
  tags?: Tag[]
  media?: MediaRef[]
  private?: boolean
}

/**
 * DNA Match
 */

export interface DnaMatch {
  handle: string
  gramps_id: string
  person1: string
  person2: string
  segment_list?: DnaSegment[]
  association?: string
}

export interface DnaSegment {
  chromosome: string
  start: number
  end: number
  cM?: number
  SNPs?: number
}

/**
 * Search Result
 */

export interface SearchResult {
  handle: string
  gramps_id: string
  object_type: string
  label: string
  name?: string
  rank?: number
}
