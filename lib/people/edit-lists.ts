/**
 * Rewriting a person's attachment lists — notes, media, tags — without
 * touching anything else on the record.
 *
 * `PUT /api/people/{handle}` replaces the row, so each helper takes the
 * fetched person and returns a copy with exactly one list rewritten. On the
 * wire `note_list` and `tag_list` are bare handle lists; `media_list` is a
 * list of MediaRef objects whose optional `rect` (a crop) must survive any
 * reordering.
 */

export interface MediaRefLike {
  _class?: string
  ref?: string
  rect?: unknown
}

export interface PersonListsLike {
  media_list?: MediaRefLike[]
  note_list?: string[]
  tag_list?: string[]
}

export function withNoteHandles<T extends PersonListsLike>(person: T, noteHandles: string[]): T {
  return { ...person, note_list: [...noteHandles] }
}

export function withTagHandles<T extends PersonListsLike>(person: T, tagHandles: string[]): T {
  return { ...person, tag_list: [...tagHandles] }
}

/** Appends a reference to the media row; a second attach of the same photo is a no-op. */
export function withMediaRefAdded<T extends PersonListsLike>(person: T, mediaHandle: string): T {
  const refs = person.media_list ?? []
  if (refs.some((ref) => ref?.ref === mediaHandle)) return { ...person }
  return { ...person, media_list: [...refs, { _class: 'MediaRef', ref: mediaHandle }] }
}

/** Detaches the reference only — the Media row itself may be shared and stays. */
export function withMediaRefRemoved<T extends PersonListsLike>(person: T, mediaHandle: string): T {
  const refs = person.media_list ?? []
  return { ...person, media_list: refs.filter((ref) => ref?.ref !== mediaHandle) }
}

/**
 * Moves the named photo's ref — whole object, crop intact — to index 0,
 * which is where Gramps convention says the portrait lives.
 */
export function withPortrait<T extends PersonListsLike>(person: T, mediaHandle: string): T {
  const refs = person.media_list ?? []
  const chosen = refs.find((ref) => ref?.ref === mediaHandle)
  if (!chosen) return { ...person }
  return {
    ...person,
    media_list: [chosen, ...refs.filter((ref) => ref !== chosen)],
  }
}
