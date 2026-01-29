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
      // Collect all unique family handles from all people
      const allFamilyHandles = new Set<string>()
      response.data.forEach((person: any) => {
        const familyList = person.family_list || person.extended?.family_list || []
        // Debug: log raw family_list for I2157 and I2175
        if (person.gramps_id === 'I2157' || person.gramps_id === 'I2175') {
          console.log(`=== API DEBUG: ${person.gramps_id} raw family_list:`, familyList)
          console.log(`=== API DEBUG: ${person.gramps_id} full person data:`, JSON.stringify(person, null, 2))
        }
        familyList.forEach((familyHandle: string) => {
          if (typeof familyHandle === 'string') {
            allFamilyHandles.add(familyHandle)
          }
        })
      })

      // Fetch all family details in one batch
      const familyMap = new Map<string, any>()
      if (allFamilyHandles.size > 0) {
        const familyHandlesArray = Array.from(allFamilyHandles)
        // Fetch families - try to get them all at once using handles filter
        const familyRules: FilterRules = {
          function: 'or',
          rules: familyHandlesArray.map(handle => ({
            name: 'HasHandle',
            values: [handle],
          })),
        }
        const familyUrl = `/api/families/?rules=${encodeRules(familyRules)}&locale=${locale}`

        try {
          const familyResponse = await apiClient.get<any[]>(familyUrl)
          if ('data' in familyResponse) {
            familyResponse.data.forEach((family: any) => {
              familyMap.set(family.handle, family)
            })
          }
        } catch (familyError) {
          console.error('Error fetching families:', familyError)
        }
      }

      // Map people with full family data
      return response.data.map((person: any) => {
        const familyHandles = person.family_list || person.extended?.family_list || []

        // First, check if extended.families already has full family objects from the API
        const existingFamilies = person.extended?.families || []
        const hasFullFamilyData = existingFamilies.length > 0 &&
          existingFamilies.some((f: any) => f.father_handle || f.mother_handle || f.handle)

        let fullFamilies: any[]

        if (hasFullFamilyData) {
          // Use the already-populated extended.families from the API
          fullFamilies = existingFamilies.map((family: any) => ({
            handle: family.handle,
            gramps_id: family.gramps_id,
            father: family.father_handle,
            mother: family.mother_handle,
            children: (family.child_ref_list || []).map((ref: any) =>
              typeof ref === 'string' ? ref : ref?.ref || ref?.handle
            ).filter(Boolean),
            relationship_type: family.type?.string || family.type,
          }))
        } else {
          // Fallback: Convert family handles to full family objects from our fetched data
          fullFamilies = familyHandles
            .map((handle: string) => familyMap.get(handle))
            .filter((f: any) => f !== undefined)
            .map((family: any) => ({
              handle: family.handle,
              gramps_id: family.gramps_id,
              father: family.father_handle,
              mother: family.mother_handle,
              children: (family.child_ref_list || []).map((ref: any) =>
                typeof ref === 'string' ? ref : ref?.ref || ref?.handle
              ).filter(Boolean),
              relationship_type: family.type?.string || family.type,
            }))
        }

        const extended = {
          primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
          families: fullFamilies,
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