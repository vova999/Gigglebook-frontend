import { PersonNode, TreeNode } from '../base/types'
import { mediaApi } from '@/lib/api/media'
import { personPortrait } from '@/lib/people/portrait'
import { t } from '@/lib/i18n'

// Get person by handle from array of people
export function getPersonByHandle(people: PersonNode[], handle: string): PersonNode | undefined {
  return people.find(p => p.handle === handle)
}

// Get person by Gramps ID from array of people
export function getPersonByGrampsId(people: PersonNode[], grampsId: string): PersonNode | undefined {
  return people.find(p => p.gramps_id === grampsId)
}

// Extract display name from person data
export function getPersonName(person: PersonNode, format: 'surname-first' | 'given-first' = 'surname-first'): string {
  const given = person.primary_name?.first_name ||
                person.profile?.name_given ||
                ''

  const surname = person.primary_name?.surname_list?.[0]?.surname ||
                  person.profile?.name_surname ||
                  ''

  if (format === 'surname-first') {
    if (surname && given) return `${surname}, ${given}`
    if (surname) return surname
    if (given) return given
  } else {
    if (given && surname) return `${given} ${surname}`
    if (given) return given
    if (surname) return surname
  }

  return t('(Unknown)')
}

// Extract birth date
export function getBirthDate(person: PersonNode): string | undefined {
  if (person.profile?.birth?.date) {
    return person.profile.birth.date
  }
  if (person.profile?.birth?.year) {
    return person.profile.birth.year.toString()
  }
  // TODO: Check event_ref_list for birth events
  return undefined
}

// Extract death date
export function getDeathDate(person: PersonNode): string | undefined {
  if (person.profile?.death?.date) {
    return person.profile.death.date
  }
  if (person.profile?.death?.year) {
    return person.profile.death.year.toString()
  }
  // TODO: Check event_ref_list for death events
  return undefined
}

/**
 * The URL of the person's portrait, or undefined if they have no photo.
 *
 * This used to hand-roll the URL and got it wrong three ways: it read the
 * Media handle off `.handle` (a MediaRef spells it `ref`), it passed the crop
 * as query parameters (Gramps takes it as path segments), and it carried no
 * token, so the browser's own <image> fetch would have been a 401. Nothing
 * noticed, because the cards drew a hardcoded placeholder and never called
 * this. They call it now.
 */
export function getPersonImageUrl(person: PersonNode, size: number = 200): string | undefined {
  const portrait = personPortrait(person)
  if (!portrait) return undefined
  return mediaApi.getMediaThumbnailUrl(portrait.handle, size, portrait.rect)
}

// Build ancestor tree (parents, grandparents, etc.)
export function buildAncestorTree(
  people: PersonNode[],
  handle: string,
  depth: number,
  maxDepth: number,
  visited: Set<string> = new Set(),
  baseUrl: string = ''
): TreeNode | null {
  if (depth > maxDepth || visited.has(handle)) return null

  visited.add(handle)

  const person = getPersonByHandle(people, handle)
  if (!person) return null

  const node: TreeNode = {
    data: person,
    handle: person.handle,
    gramps_id: person.gramps_id,
    name: getPersonName(person),
    birth: getBirthDate(person),
    death: getDeathDate(person),
    gender: person.gender,
    imageUrl: getPersonImageUrl(person),
    children: [],
  }

  // Get parents - check multiple possible locations for parent family data
  const parentFamily = person.extended?.primary_parent_family ||
                       person.primary_parent_family ||
                       person.profile?.primary_parent_family

  if (parentFamily && depth < maxDepth) {
    const parents: TreeNode[] = []

    // Father - check multiple possible field names
    const fatherHandle = parentFamily.father ||
                        parentFamily.father_handle ||
                        parentFamily.father_id

    if (fatherHandle) {
      const fatherNode = buildAncestorTree(people, fatherHandle, depth + 1, maxDepth, visited, baseUrl)
      if (fatherNode) parents.push(fatherNode)
    }

    // Mother - check multiple possible field names
    const motherHandle = parentFamily.mother ||
                        parentFamily.mother_handle ||
                        parentFamily.mother_id

    if (motherHandle) {
      const motherNode = buildAncestorTree(people, motherHandle, depth + 1, maxDepth, visited, baseUrl)
      if (motherNode) parents.push(motherNode)
    }

    node.children = parents
  }

  return node
}