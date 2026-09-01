import { apiClient } from '@/lib/api/client'
import { PersonNode } from '@/components/charts/base/types'
import { t } from '@/lib/i18n'

interface FilterRule {
  name: string
  values: (string | number)[]
}

interface FilterRules {
  function: 'or' | 'and'
  rules: FilterRule[]
}

// Encode filter rules for API
export function encodeRules(rules: FilterRules): string {
  return encodeURIComponent(JSON.stringify(rules))
}

// Fetch people for ancestor/descendant tree
export async function getTreePeople(
  grampsId: string,
  maxAncestors: number,
  maxDescendants: number,
  locale: string = 'en'
): Promise<PersonNode[]> {
  const rules: FilterRules = {
    function: 'or',
    rules: [
      {
        name: 'IsLessThanNthGenerationAncestorOf',
        values: [grampsId, maxAncestors + 1],
      },
      {
        name: 'IsLessThanNthGenerationDescendantOf',
        values: [grampsId, maxDescendants + 1],
      },
    ],
  }

  const encodedRules = encodeRules(rules)
  const url = `/api/people/?rules=${encodedRules}&locale=${locale}&profile=self&extend=event_ref_list,primary_parent_family,family_list`

  try {
    const response = await apiClient.get<PersonNode[]>(url)

    if ('data' in response) {
      // The extended fields come directly on the person object, not nested.
      // NOTE: person.family_list is just family HANDLES — the expanded family
      // objects (father_handle / mother_handle / child_ref_list) arrive under
      // extended.families, same as in getRelationshipPeople. Normalize them so
      // chart code can read father/mother/children directly.
      return response.data.map((person: any) => {
        const families = (person.extended?.families || person.extended?.family_list || [])
          .filter((family: any) => family && typeof family === 'object')
          .map((family: any) => ({
            handle: family.handle,
            gramps_id: family.gramps_id,
            father: family.father_handle ?? family.father,
            mother: family.mother_handle ?? family.mother,
            children: (family.child_ref_list || family.children || [])
              .map((ref: any) => (typeof ref === 'string' ? ref : ref?.ref || ref?.handle))
              .filter(Boolean),
            relationship_type: family.type?.string || family.type,
          }))

        return {
          ...person,
          extended: {
            primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
            families,
            event_ref_list: person.event_ref_list || person.extended?.event_ref_list || [],
          },
        }
      })
    }

    throw new Error(t('Failed to fetch tree data'))
  } catch (error) {
    console.error('Error fetching tree people:', error)
    return []
  }
}

// Fetch people for relationship graph
export async function getRelationshipPeople(
  grampsId: string,
  maxDegrees: number,
  locale: string = 'en'
): Promise<PersonNode[]> {
  const rules: FilterRules = {
    function: 'or',
    rules: [
      {
        name: 'DegreesOfSeparation',
        values: [grampsId, maxDegrees],
      },
    ],
  }

  const encodedRules = encodeRules(rules)
  const url = `/api/people/?rules=${encodedRules}&locale=${locale}&profile=self&extend=event_ref_list,primary_parent_family,family_list`

  try {
    const response = await apiClient.get<PersonNode[]>(url)

    if ('data' in response) {
      // `extend=family_list` already returns each person's families fully
      // expanded (father_handle / mother_handle / child_ref_list) under
      // `extended.families`, so no separate /api/families/ round-trip is needed.
      return response.data.map((person: any) => {
        const families = (person.extended?.families || []).map((family: any) => ({
          handle: family.handle,
          gramps_id: family.gramps_id,
          father: family.father_handle,
          mother: family.mother_handle,
          children: (family.child_ref_list || [])
            .map((ref: any) => (typeof ref === 'string' ? ref : ref?.ref || ref?.handle))
            .filter(Boolean),
          relationship_type: family.type?.string || family.type,
        }))

        return {
          ...person,
          extended: {
            primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
            families,
            event_ref_list: person.event_ref_list || person.extended?.event_ref_list || [],
          },
        }
      })
    }

    throw new Error(t('Failed to fetch relationship data'))
  } catch (error) {
    console.error('Error fetching relationship people:', error)
    return []
  }
}

// Fetch single person data
export async function getPersonData(
  grampsId: string,
  locale: string = 'en'
): Promise<PersonNode | null> {
  // The /api/people/{id} path expects a HANDLE, not a Gramps ID (e.g. "I2158"),
  // so we look the person up by Gramps ID via a HasIdOf rule on the list
  // endpoint — the same endpoint (and shape) the graph already uses.
  const rules: FilterRules = {
    function: 'and',
    rules: [{ name: 'HasIdOf', values: [grampsId] }],
  }
  const url = `/api/people/?rules=${encodeRules(rules)}&locale=${locale}&profile=self&extend=event_ref_list,primary_parent_family,family_list`

  try {
    const response = await apiClient.get<PersonNode[]>(url)

    if ('data' in response && Array.isArray(response.data) && response.data.length > 0) {
      const person: any = response.data[0]
      return {
        ...person,
        extended: {
          ...person.extended,
          // Prefer the fully-expanded family objects; fall back to handle list.
          families: person.extended?.families || person.extended?.family_list || [],
        },
      }
    }

    throw new Error(t('Failed to fetch person data'))
  } catch (error) {
    console.error('Error fetching person data:', error)
    return null
  }
}