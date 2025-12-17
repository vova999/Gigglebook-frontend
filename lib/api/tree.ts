import { apiClient } from '@/lib/api/client'
import { PersonNode } from '@/components/charts/base/types'
import { getHomePerson as getHomePersonFromAuth } from '@/lib/auth/tokens'

interface FilterRule {
  name: string
  values: (string | number)[]
}

interface FilterRules {
  function: 'or' | 'and'
  rules: FilterRule[]
}

// Encode filter rules for API
function encodeRules(rules: FilterRules): string {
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
      // The extended fields come directly on the person object, not nested
      return response.data.map((person: any) => {
        // Create extended object with the extended fields that are directly on the person
        const extended = {
          primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
          families: person.family_list || person.extended?.family_list || person.extended?.families || [],
          event_ref_list: person.event_ref_list || person.extended?.event_ref_list || []
        }

        console.log(`Person ${person.gramps_id} extended data:`, extended)

        return {
          ...person,
          extended: extended
        }
      })
    }

    throw new Error('Failed to fetch tree data')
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
      // The extended fields come directly on the person object, not nested
      return response.data.map((person: any) => {
        // Create extended object with the extended fields that are directly on the person
        const extended = {
          primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
          families: person.family_list || person.extended?.family_list || person.extended?.families || [],
          event_ref_list: person.event_ref_list || person.extended?.event_ref_list || []
        }

        return {
          ...person,
          extended: extended
        }
      })
    }

    throw new Error('Failed to fetch relationship data')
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
  const url = `/api/people/${grampsId}?locale=${locale}&profile=self&extend=event_ref_list,primary_parent_family,family_list`

  try {
    const response = await apiClient.get<PersonNode>(url)

    if ('data' in response) {
      const person: any = response.data
      return {
        ...person,
        extended: {
          ...person.extended,
          families: person.extended?.family_list || person.extended?.families || [],
        },
      }
    }

    throw new Error('Failed to fetch person data')
  } catch (error) {
    console.error('Error fetching person data:', error)
    return null
  }
}

// Get home person from settings or API
export async function getHomePerson(): Promise<string | null> {
  // First check tree settings
  const storedHome = getHomePersonFromAuth()
  if (storedHome) {
    return storedHome
  }

  // Otherwise fetch from API settings
  try {
    const response = await apiClient.get('/api/settings/')
    if ('data' in response && response.data) {
      const settings = response.data as any
      if (settings.homePerson) {
        // Store using the proper tree settings function
        const { setHomePerson } = await import('@/lib/auth/tokens')
        setHomePerson(settings.homePerson)
        return settings.homePerson
      }
    }
  } catch (error) {
    console.error('Error fetching home person:', error)
  }

  return null
}