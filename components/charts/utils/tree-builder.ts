import { PersonNode, TreeNode } from '../base/types'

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

  return '(Unknown)'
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

// Get image URL for person
export function getPersonImageUrl(person: PersonNode, baseUrl: string = ''): string | undefined {
  if (!person.media_list || person.media_list.length === 0) {
    return undefined
  }

  const firstMedia = person.media_list[0]
  const rect = firstMedia.rect

  // Build URL with crop parameters if rect is provided
  let url = `${baseUrl}/api/media/${firstMedia.handle}/thumbnail/200`

  if (rect && rect.length === 4) {
    const [x1, y1, x2, y2] = rect
    url += `?x1=${x1}&y1=${y1}&x2=${x2}&y2=${y2}`
  }

  return url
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
  console.log(`Building ancestor tree - depth: ${depth}, handle: ${handle}, maxDepth: ${maxDepth}`)

  if (depth > maxDepth || visited.has(handle)) {
    console.log(`Stopping - depth exceeded or already visited: depth=${depth}, visited=${visited.has(handle)}`)
    return null
  }

  visited.add(handle)

  const person = getPersonByHandle(people, handle)
  if (!person) {
    console.log(`Person not found with handle: ${handle}`)
    return null
  }

  console.log(`Processing person: ${person.gramps_id}`, person)

  const node: TreeNode = {
    data: person,
    handle: person.handle,
    gramps_id: person.gramps_id,
    name: getPersonName(person),
    birth: getBirthDate(person),
    death: getDeathDate(person),
    gender: person.gender,
    imageUrl: getPersonImageUrl(person, baseUrl),
    children: [],
  }

  // Get parents - check multiple possible locations for parent family data
  const parentFamily = person.extended?.primary_parent_family ||
                       person.primary_parent_family ||
                       person.profile?.primary_parent_family

  console.log(`Parent family for ${person.gramps_id}:`, parentFamily)

  if (parentFamily && depth < maxDepth) {
    const parents: TreeNode[] = []

    // Father - check multiple possible field names
    const fatherHandle = parentFamily.father ||
                        parentFamily.father_handle ||
                        parentFamily.father_id

    if (fatherHandle) {
      console.log(`Found father handle: ${fatherHandle}`)
      const fatherNode = buildAncestorTree(
        people,
        fatherHandle,
        depth + 1,
        maxDepth,
        visited,
        baseUrl
      )
      if (fatherNode) {
        parents.push(fatherNode)
      }
    }

    // Mother - check multiple possible field names
    const motherHandle = parentFamily.mother ||
                        parentFamily.mother_handle ||
                        parentFamily.mother_id

    if (motherHandle) {
      console.log(`Found mother handle: ${motherHandle}`)
      const motherNode = buildAncestorTree(
        people,
        motherHandle,
        depth + 1,
        maxDepth,
        visited,
        baseUrl
      )
      if (motherNode) {
        parents.push(motherNode)
      }
    }

    node.children = parents
    console.log(`Added ${parents.length} parents to ${person.gramps_id}`)
  } else {
    console.log(`No parent family or max depth reached for ${person.gramps_id}`)
  }

  return node
}

// Build descendant tree (children, grandchildren, etc.)
export function buildDescendantTree(
  people: PersonNode[],
  handle: string,
  depth: number,
  maxDepth: number,
  visited: Set<string> = new Set(),
  baseUrl: string = ''
): TreeNode | null {
  console.log(`Building descendant tree - depth: ${depth}, handle: ${handle}, maxDepth: ${maxDepth}`)

  if (depth > maxDepth || visited.has(handle)) {
    console.log(`Stopping - depth exceeded or already visited: depth=${depth}, visited=${visited.has(handle)}`)
    return null
  }

  visited.add(handle)

  const person = getPersonByHandle(people, handle)
  if (!person) {
    console.log(`Person not found with handle: ${handle}`)
    return null
  }

  console.log(`Processing person: ${person.gramps_id}`, person)

  const node: TreeNode = {
    data: person,
    handle: person.handle,
    gramps_id: person.gramps_id,
    name: getPersonName(person),
    birth: getBirthDate(person),
    death: getDeathDate(person),
    gender: person.gender,
    imageUrl: getPersonImageUrl(person, baseUrl),
    children: [],
  }

  // Get children from families - check multiple possible locations
  const families = person.extended?.families ||
                  person.extended?.family_list ||
                  person.families ||
                  person.family_list ||
                  []

  console.log(`Families for ${person.gramps_id}:`, families)

  if (families.length > 0 && depth < maxDepth) {
    const childNodes: TreeNode[] = []

    for (const family of families) {
      console.log(`Processing family:`, family)

      // Check multiple possible field names for children
      const childHandles = family.children ||
                          family.child_ref_list ||
                          family.child_handles ||
                          []

      console.log(`Children in family:`, childHandles)

      if (childHandles && childHandles.length > 0) {
        for (const childHandle of childHandles) {
          // Handle both string handles and object references
          const handle = typeof childHandle === 'string' ? childHandle : childHandle.handle || childHandle.ref

          if (handle) {
            console.log(`Processing child handle: ${handle}`)
            const childNode = buildDescendantTree(
              people,
              handle,
              depth + 1,
              maxDepth,
              visited,
              baseUrl
            )
            if (childNode) {
              childNodes.push(childNode)
            }
          }
        }
      }
    }

    node.children = childNodes
    console.log(`Added ${childNodes.length} children to ${person.gramps_id}`)
  } else {
    console.log(`No families or max depth reached for ${person.gramps_id}`)
  }

  return node
}

// Build hourglass tree (both ancestors and descendants)
export function buildHourglassTree(
  people: PersonNode[],
  handle: string,
  maxAncestors: number,
  maxDescendants: number,
  baseUrl: string = ''
): TreeNode | null {
  const person = getPersonByHandle(people, handle)
  if (!person) {
    return null
  }

  // Build the center person node
  const centerNode: TreeNode = {
    data: person,
    handle: person.handle,
    gramps_id: person.gramps_id,
    name: getPersonName(person),
    birth: getBirthDate(person),
    death: getDeathDate(person),
    gender: person.gender,
    imageUrl: getPersonImageUrl(person, baseUrl),
    children: [],
  }

  // Add ancestors (as children in the tree structure for visualization)
  const ancestorVisited = new Set<string>([handle])
  const parentFamily = person.extended?.primary_parent_family

  if (parentFamily && maxAncestors > 0) {
    const parents: TreeNode[] = []

    if (parentFamily.father) {
      const fatherNode = buildAncestorTree(
        people,
        parentFamily.father,
        1,
        maxAncestors,
        ancestorVisited,
        baseUrl
      )
      if (fatherNode) {
        parents.push(fatherNode)
      }
    }

    if (parentFamily.mother) {
      const motherNode = buildAncestorTree(
        people,
        parentFamily.mother,
        1,
        maxAncestors,
        ancestorVisited,
        baseUrl
      )
      if (motherNode) {
        parents.push(motherNode)
      }
    }

    // Store ancestors separately for hourglass layout
    centerNode.children = parents
  }

  // Add descendants (we'll need special handling in the visualization)
  const descendantVisited = new Set<string>([handle])
  const families = person.extended?.families || []

  if (families.length > 0 && maxDescendants > 0) {
    const descendants: TreeNode[] = []

    for (const family of families) {
      if (family.children) {
        for (const childHandle of family.children) {
          const childNode = buildDescendantTree(
            people,
            childHandle,
            1,
            maxDescendants,
            descendantVisited,
            baseUrl
          )
          if (childNode) {
            descendants.push(childNode)
          }
        }
      }
    }

    // Store descendants in a special property for hourglass layout
    centerNode._children = descendants
  }

  return centerNode
}

// Create an empty/unknown person node
export function createEmptyNode(label: string = 'Unknown'): TreeNode {
  return {
    data: {
      handle: `empty-${Math.random()}`,
      gramps_id: '',
    },
    handle: `empty-${Math.random()}`,
    gramps_id: '',
    name: label,
    children: [],
  }
}