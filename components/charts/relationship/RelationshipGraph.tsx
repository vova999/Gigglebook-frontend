'use client'

import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { Graphviz } from '@hpcc-js/wasm'
import { BaseChartProps, PersonNode, DEFAULT_DIMENSIONS } from '../base/types'
import { getTreeSettings } from '@/app/(main)/tree/components/TreeSettings'
import { getRelationshipPeople } from '@/lib/api/tree'
import { getPersonName } from '../utils/tree-builder'

interface RelationshipNode {
  id: string
  person: PersonNode | null  // null for marriage nodes
  x: number
  y: number
  isMarriageNode?: boolean
  familyHandle?: string  // For marriage nodes, store the family handle
}

interface RelationshipEdge {
  from: string
  to: string
  type: 'spouse' | 'child'  // 'spouse' connects parent to marriage node, 'child' connects marriage to child
}

export function RelationshipGraph({ personId, onPersonSelect, settings }: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [nodes, setNodes] = useState<RelationshipNode[]>([])
  const [edges, setEdges] = useState<RelationshipEdge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load relationship data
  useEffect(() => {
    const loadRelationshipData = async () => {
      if (!personId) return

      setLoading(true)
      setError(null)

      // #region agent log
      fetch('http://127.0.0.1:7243/ingest/9b6ae4c4-558a-4d94-b476-bd16f0dd8dd1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'RelationshipGraph.tsx:loadRelationshipData',message:'Starting data load',data:{personId},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C'})}).catch(()=>{});
      // #endregion

      try {
        const treeSettings = { ...getTreeSettings(), ...settings }
        const people = await getRelationshipPeople(
          personId,
          treeSettings.maxDegreeOfSeparation,
          'en'
        )

        if (people.length === 0) {
          setError('No data found for this person')
          return
        }

        // Build graph structure
        const graphNodes: RelationshipNode[] = []
        const graphEdges: RelationshipEdge[] = []
        const marriageNodes = new Map<string, string>()  // familyKey -> marriageNodeId
        const personHandleSet = new Set<string>()

        // Create nodes for all people
        people.forEach((person) => {
          graphNodes.push({
            id: person.handle,
            person: person,
            x: 0,
            y: 0,
            isMarriageNode: false,
          })
          personHandleSet.add(person.handle)
        })

        // Helper to get or create a marriage node for a family
        const getOrCreateMarriageNode = (fatherHandle: string | null, motherHandle: string | null, familyHandle?: string): string | null => {
          if (!fatherHandle && !motherHandle) return null
          
          // Use family handle if available, otherwise create key from parent handles
          const familyKey = familyHandle || [fatherHandle || 'unknown', motherHandle || 'unknown'].sort().join('-')
          
          if (marriageNodes.has(familyKey)) {
            return marriageNodes.get(familyKey)!
          }
          
          // Check if at least one parent exists in our graph
          const hasFather = fatherHandle && personHandleSet.has(fatherHandle)
          const hasMother = motherHandle && personHandleSet.has(motherHandle)
          
          if (!hasFather && !hasMother) return null
          
          const marriageNodeId = `marriage_${familyKey}`
          graphNodes.push({
            id: marriageNodeId,
            person: null,
            x: 0,
            y: 0,
            isMarriageNode: true,
            familyHandle: familyKey,
          })
          marriageNodes.set(familyKey, marriageNodeId)
          
          // Connect available parents to marriage node
          if (hasFather && fatherHandle) {
            graphEdges.push({
              from: fatherHandle,
              to: marriageNodeId,
              type: 'spouse',
            })
          }
          if (hasMother && motherHandle) {
            graphEdges.push({
              from: motherHandle,
              to: marriageNodeId,
              type: 'spouse',
            })
          }
          
          return marriageNodeId
        }

        // Create edges for family relationships
        // Build parent-child relationships by examining each person's primary_parent_family
        people.forEach((person) => {
          const parentFamily = person.extended?.primary_parent_family

          if (parentFamily && typeof parentFamily === 'object') {
            // Check multiple possible field names for parent handles
            const fatherHandle = (parentFamily as any).father ||
                                (parentFamily as any).father_handle ||
                                (parentFamily as any).father_ref ||
                                null

            const motherHandle = (parentFamily as any).mother ||
                                (parentFamily as any).mother_handle ||
                                (parentFamily as any).mother_ref ||
                                null

            const familyHandle = (parentFamily as any).handle ||
                                (parentFamily as any).gramps_id ||
                                null

            // Get or create marriage node and connect child to it
            const marriageNodeId = getOrCreateMarriageNode(fatherHandle, motherHandle, familyHandle)
            
            if (marriageNodeId) {
              // Child connects FROM the marriage node
              graphEdges.push({
                from: marriageNodeId,
                to: person.handle,
                type: 'child',
              })
            }
          }
        })

        console.log('Relationship graph - nodes:', graphNodes.length, 'edges:', graphEdges.length)

        // #region agent log
        fetch('http://127.0.0.1:7243/ingest/9b6ae4c4-558a-4d94-b476-bd16f0dd8dd1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'RelationshipGraph.tsx:beforeDOT',message:'About to generate DOT',data:{nodesCount:graphNodes.length,edgesCount:graphEdges.length},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B'})}).catch(()=>{});
        // #endregion

        // Generate DOT notation for Graphviz
        const dotGraph = generateDOT(graphNodes, graphEdges, personId)

        // #region agent log
        fetch('http://127.0.0.1:7243/ingest/9b6ae4c4-558a-4d94-b476-bd16f0dd8dd1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'RelationshipGraph.tsx:afterDOT',message:'DOT generated successfully',data:{dotLength:dotGraph.length},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B'})}).catch(()=>{});
        // #endregion

        // Render with Graphviz to get coordinates
        const graphviz = await Graphviz.load()
        const svg = await graphviz.layout(dotGraph, 'svg', 'dot')

        // Parse SVG to extract node positions
        const parser = new DOMParser()
        const svgDoc = parser.parseFromString(svg, 'image/svg+xml')
        const svgElement = svgDoc.querySelector('svg')

        if (svgElement) {
          // Extract node positions from the Graphviz SVG
          const gElements = svgDoc.querySelectorAll('g.node')
          const updatedNodes = graphNodes.map(node => ({ ...node }))

          gElements.forEach((gElement) => {
            // Get the title element which contains the node ID
            const titleElement = gElement.querySelector('title')
            if (!titleElement) return

            // Extract node ID from title (format is "node_HANDLE")
            const titleText = titleElement.textContent || ''
            const id = titleText.replace(/^node_/, '').replace(/^"/, '').replace(/"$/, '')

            // Get the polygon, ellipse, circle, or path element for position
            const polygon = gElement.querySelector('polygon')
            const ellipse = gElement.querySelector('ellipse')
            const circle = gElement.querySelector('circle')
            const path = gElement.querySelector('path')
            const text = gElement.querySelector('text')

            if (id) {
              let cx = 0, cy = 0

              if (polygon) {
                // Calculate center from polygon points
                const points = polygon.getAttribute('points') || ''
                const coords = points.trim().split(/\s+/).map(p => {
                  const parts = p.split(',').map(Number)
                  return { x: parts[0] || 0, y: parts[1] || 0 }
                })
                if (coords.length > 0) {
                  cx = coords.reduce((sum, coord) => sum + coord.x, 0) / coords.length
                  cy = coords.reduce((sum, coord) => sum + coord.y, 0) / coords.length
                }
              } else if (ellipse) {
                cx = parseFloat(ellipse.getAttribute('cx') || '0')
                cy = parseFloat(ellipse.getAttribute('cy') || '0')
              } else if (circle) {
                cx = parseFloat(circle.getAttribute('cx') || '0')
                cy = parseFloat(circle.getAttribute('cy') || '0')
              } else if (path) {
                // For point nodes, parse the path d attribute to get center
                const d = path.getAttribute('d') || ''
                const match = d.match(/M\s*([\d.-]+)[,\s]+([\d.-]+)/)
                if (match && match[1] && match[2]) {
                  cx = parseFloat(match[1])
                  cy = parseFloat(match[2])
                }
              } else if (text) {
                // Use text position as fallback
                cx = parseFloat(text.getAttribute('x') || '0')
                cy = parseFloat(text.getAttribute('y') || '0')
              }

              const nodeIndex = updatedNodes.findIndex(n => n.id === id)
              if (nodeIndex >= 0 && updatedNodes[nodeIndex]) {
                updatedNodes[nodeIndex]!.x = cx
                updatedNodes[nodeIndex]!.y = cy
              }
            }
          })

          // #region agent log
          fetch('http://127.0.0.1:7243/ingest/9b6ae4c4-558a-4d94-b476-bd16f0dd8dd1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'RelationshipGraph.tsx:success',message:'Graph loaded successfully',data:{nodesCount:updatedNodes.length,edgesCount:graphEdges.length},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'D'})}).catch(()=>{});
          // #endregion
          setNodes(updatedNodes)
          setEdges(graphEdges)
        }
      } catch (err) {
        // #region agent log
        fetch('http://127.0.0.1:7243/ingest/9b6ae4c4-558a-4d94-b476-bd16f0dd8dd1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'RelationshipGraph.tsx:catch',message:'Error loading data',data:{error:String(err),stack:(err as Error)?.stack},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        console.error('Error loading relationship data:', err)
        setError('Failed to load relationship graph')
      } finally {
        setLoading(false)
      }
    }

    loadRelationshipData()
  }, [personId, settings])

  // Generate DOT notation for Graphviz
  function generateDOT(nodes: RelationshipNode[], edges: RelationshipEdge[], centerPersonId: string): string {
    // Helper to create safe node ID for DOT notation
    const safeNodeId = (id: string) => `"node_${id.replace(/"/g, '\\"')}"`

    const lines: string[] = []
    lines.push('digraph G {')
    lines.push('  rankdir=TB;')
    lines.push('  ranksep=1.2;')
    lines.push('  nodesep=0.5;')
    lines.push('  ordering=out;')  // Order nodes by their edge order
    lines.push('  node [shape=box, style=filled, fillcolor=white, width=2.5, height=1.0];')
    lines.push('')

    // Add person nodes
    nodes.forEach(node => {
      if (!node.isMarriageNode && node.person) {
        const person = node.person
        const name = getPersonName(person).replace(/"/g, '\\"')
        const isCenter = person.gramps_id === centerPersonId
        const fillColor = isCenter ? 'lightblue' : 'white'
        lines.push(`  ${safeNodeId(node.id)} [label="${name}\\n${person.gramps_id}", fillcolor="${fillColor}"];`)
      }
    })

    lines.push('')

    // Add marriage nodes (small points)
    nodes.forEach(node => {
      if (node.isMarriageNode) {
        lines.push(`  ${safeNodeId(node.id)} [shape=point, width=0.2, height=0.2];`)
      }
    })

    lines.push('')
    
    // Group children by their parent marriage - siblings should be at the same rank
    // But only for marriages that have multiple children in our graph
    const marriageToChildren = new Map<string, string[]>()
    edges.forEach(edge => {
      if (edge.type === 'child') {
        const children = marriageToChildren.get(edge.from) || []
        children.push(edge.to)
        marriageToChildren.set(edge.from, children)
      }
    })
    
    // Find the center person's parent marriage to identify the parent generation
    const centerNode = nodes.find(n => n.person?.gramps_id === centerPersonId)
    const centerParentFamily = centerNode?.person?.extended?.primary_parent_family
    
    if (centerParentFamily) {
      const fatherRef = (centerParentFamily as any)?.father || (centerParentFamily as any)?.father_handle
      const motherRef = (centerParentFamily as any)?.mother || (centerParentFamily as any)?.mother_handle
      
      const findParentHandle = (ref: string | null): string | null => {
        if (!ref) return null
        const byHandle = nodes.find(n => n.id === ref)
        if (byHandle) return byHandle.id
        const byGrampsId = nodes.find(n => n.person?.gramps_id === ref)
        if (byGrampsId) return byGrampsId.id
        return null
      }
      
      const fatherHandle = findParentHandle(fatherRef)
      const motherHandle = findParentHandle(motherRef)
      
      // Find what marriage nodes the father and mother came from (their parent's marriages)
      // All children of these marriages are aunts/uncles and should be at the same level as parents
      const grandparentMarriages = new Set<string>()
      edges.forEach(edge => {
        if (edge.type === 'child') {
          if (edge.to === fatherHandle || edge.to === motherHandle) {
            grandparentMarriages.add(edge.from)
          }
        }
      })
      
      // Collect ALL people in the parent generation (parents + all their siblings from both sides)
      // IMPORTANT: Do NOT include the center person or their spouses, only parents and aunts/uncles
      const parentGeneration = new Set<string>()
      if (fatherHandle) parentGeneration.add(fatherHandle)
      if (motherHandle) parentGeneration.add(motherHandle)
      
      // Find the center person's spouses so we can exclude them
      const centerPersonSpouses = new Set<string>()
      const centerPersonMarriages = new Set<string>()
      edges.forEach(edge => {
        if (edge.type === 'spouse' && edge.from === centerNode?.id) {
          centerPersonMarriages.add(edge.to)
        }
      })
      edges.forEach(edge => {
        if (edge.type === 'spouse' && centerPersonMarriages.has(edge.to) && edge.from !== centerNode?.id) {
          centerPersonSpouses.add(edge.from)
        }
      })
      
      grandparentMarriages.forEach(marriageId => {
        const children = marriageToChildren.get(marriageId) || []
        children.forEach(child => {
          // Don't add the center person or their spouses to the parent generation
          if (child !== centerNode?.id && !centerPersonSpouses.has(child)) {
            parentGeneration.add(child)
          }
        })
      })
      
      // Note: We removed the parent generation subgraph to avoid conflicts with spouse subgraphs.
      // Siblings will be at the same level naturally due to sharing the same parent marriage node.
    }

    lines.push('')

    // Group spouse relationships - spouses should be at the same rank
    // First, find all spouse pairs per marriage node
    const marriageToSpouses = new Map<string, string[]>()
    edges.forEach(edge => {
      if (edge.type === 'spouse') {
        const spouses = marriageToSpouses.get(edge.to) || []
        spouses.push(edge.from)
        marriageToSpouses.set(edge.to, spouses)
      }
    })

    // Helper to get person gender from node ID
    const getPersonGender = (nodeId: string): number => {
      const node = nodes.find(n => n.id === nodeId)
      return node?.person?.gender ?? 2  // 1=male, 0=female, 2=unknown
    }
    
    // Helper to get person birth year from node ID (for age ordering)
    const getPersonBirthYear = (nodeId: string): number => {
      const node = nodes.find(n => n.id === nodeId)
      return node?.person?.profile?.birth?.year ?? 9999  // Unknown = sort to end
    }
    
    // Find the center person (home person) node
    const centerPersonNode = nodes.find(n => n.person?.gramps_id === centerPersonId)
    const centerPersonParentFamily = centerPersonNode?.person?.extended?.primary_parent_family
    
    // Get father and mother - could be handles or gramps_ids
    const fatherRef = (centerPersonParentFamily as any)?.father || 
                      (centerPersonParentFamily as any)?.father_handle || null
    const motherRef = (centerPersonParentFamily as any)?.mother || 
                      (centerPersonParentFamily as any)?.mother_handle || null
    
    // Find actual handles by matching either handle or gramps_id
    const findPersonHandle = (ref: string | null): string | null => {
      if (!ref) return null
      // Try to find by handle first
      const byHandle = nodes.find(n => n.id === ref)
      if (byHandle) return byHandle.id
      // Try to find by gramps_id
      const byGrampsId = nodes.find(n => n.person?.gramps_id === ref)
      if (byGrampsId) return byGrampsId.id
      return null
    }
    
    const centerPersonFatherHandle = findPersonHandle(fatherRef)
    const centerPersonMotherHandle = findPersonHandle(motherRef)
    

    // Find all spouses for each person (to handle multiple marriages)
    const personToAllSpouses = new Map<string, Set<string>>()
    const personToMarriages = new Map<string, string[]>()
    
    marriageToSpouses.forEach((spouses, marriageNodeId) => {
      spouses.forEach(spouseId => {
        // For each person in this marriage, track all their other spouses
        const otherSpouses = spouses.filter(s => s !== spouseId)
        
        if (!personToAllSpouses.has(spouseId)) {
          personToAllSpouses.set(spouseId, new Set())
        }
        otherSpouses.forEach(os => personToAllSpouses.get(spouseId)!.add(os))
        
        // Track marriages per person
        if (!personToMarriages.has(spouseId)) {
          personToMarriages.set(spouseId, [])
        }
        personToMarriages.get(spouseId)!.push(marriageNodeId)
      })
    })

    // Sort function for people: males first (by age), then females (by age)
    // This puts father on LEFT, mother on RIGHT
    // Special handling for center person's parents: father first, mother second
    const sortPeopleByGenderAndAge = (people: string[], isParentGeneration: boolean = false) => {
      return [...people].sort((a, b) => {
        const genderA = getPersonGender(a)
        const genderB = getPersonGender(b)
        const birthYearA = getPersonBirthYear(a)
        const birthYearB = getPersonBirthYear(b)

        // If this is the parent generation, prioritize center person's parents
        if (isParentGeneration) {
          // Center person's father should be first (LEFT)
          if (a === centerPersonFatherHandle) return -1
          if (b === centerPersonFatherHandle) return 1
          // Center person's mother should be second (RIGHT, after father)
          if (a === centerPersonMotherHandle && b !== centerPersonFatherHandle) return -1
          if (b === centerPersonMotherHandle && a !== centerPersonFatherHandle) return 1
        }

        // Males (1) come first (LEFT), females (0) come after (RIGHT)
        if (genderA === 1 && genderB !== 1) return -1
        if (genderA !== 1 && genderB === 1) return 1

        // Within same gender, sort by birth year (older = smaller year = left)
        if (genderA === genderB) {
          return birthYearA - birthYearB
        }

        // Females after males
        if (genderA === 0 && genderB !== 0) return 1
        if (genderA !== 0 && genderB === 0) return -1

        return 0
      })
    }

    // Build a set of people in parent generation for quick lookup
    const parentGenerationSet = new Set<string>()
    // We'll populate this after the parent generation subgraph code above
    // For now, we need to re-derive it here since it was scoped to the earlier block
    if (centerPersonNode) {
      const cpf = centerPersonNode.person?.extended?.primary_parent_family
      if (cpf) {
        const fr = (cpf as any)?.father || (cpf as any)?.father_handle
        const mr = (cpf as any)?.mother || (cpf as any)?.mother_handle
        const fh = findPersonHandle(fr)
        const mh = findPersonHandle(mr)
        if (fh) parentGenerationSet.add(fh)
        if (mh) parentGenerationSet.add(mh)
        
        // Find grandparent marriages and their children
        edges.forEach(edge => {
          if (edge.type === 'child' && (edge.to === fh || edge.to === mh)) {
            const children = marriageToChildren.get(edge.from) || []
            children.forEach(c => {
              if (c !== centerPersonNode?.id) {
                parentGenerationSet.add(c)
              }
            })
          }
        })
      }
    }

    // Create subgraphs for same-rank spouses
    // Group all people who should be on the same rank (a person and ALL their spouses)
    let subgraphCount = 0
    const orderingEdges: string[] = []
    const processedGroups = new Set<string>()
    
    // Process each person who has multiple spouses
    personToAllSpouses.forEach((allSpouses, personId) => {
      if (allSpouses.size >= 2) {
        
        // This person has multiple spouses - create a group with all of them
        const groupKey = [personId, ...Array.from(allSpouses)].sort().join('-')
        if (processedGroups.has(groupKey)) return
        processedGroups.add(groupKey)
        
        const allPeopleInGroup = [personId, ...Array.from(allSpouses)]
        const marriageNodesInGroup = personToMarriages.get(personId) || []
        
        // Check if this is the parent generation (contains center person's parents)
        const isParentGen = allPeopleInGroup.includes(centerPersonFatherHandle || '') || 
                          allPeopleInGroup.includes(centerPersonMotherHandle || '')
        
        // Sort people by gender and age
        const sortedPeople = sortPeopleByGenderAndAge(allPeopleInGroup, isParentGen)
        
        // Create subgraph with all spouses and marriage nodes at same rank
        lines.push(`  subgraph cluster_multi_${subgraphCount++} {`)
        lines.push('    rank=same;')
        lines.push('    style=invis;')
        sortedPeople.forEach(p => {
          lines.push(`    ${safeNodeId(p)};`)
        })
        marriageNodesInGroup.forEach(m => {
          lines.push(`    ${safeNodeId(m)};`)
        })
        lines.push('  }')
        
        // Add invisible edges to enforce left-to-right ordering
        for (let i = 0; i < sortedPeople.length - 1; i++) {
          const currentNode = sortedPeople[i]
          const nextNode = sortedPeople[i + 1]
          if (currentNode && nextNode) {
            orderingEdges.push(`  ${safeNodeId(currentNode)} -> ${safeNodeId(nextNode)} [style=invis, constraint=false];`)
          }
        }
      }
    })
    
    // Also handle regular two-spouse marriages that weren't part of multi-spouse groups
    marriageToSpouses.forEach((spouses, marriageNodeId) => {
      if (spouses.length === 2) {
        
        // Check if either spouse has multiple marriages (already handled above)
        const spouse1MultiSpouse = (personToAllSpouses.get(spouses[0] || '')?.size || 0) >= 2
        const spouse2MultiSpouse = (personToAllSpouses.get(spouses[1] || '')?.size || 0) >= 2
        
        if (!spouse1MultiSpouse && !spouse2MultiSpouse) {
          // Check if this is the parent generation
          const isParentGen = spouses.includes(centerPersonFatherHandle || '') || 
                             spouses.includes(centerPersonMotherHandle || '')
          
          // Regular two-spouse marriage - sort by gender and age
          const sortedSpouses = sortPeopleByGenderAndAge(spouses, isParentGen)
          
          lines.push(`  subgraph cluster_pair_${subgraphCount++} {`)
          lines.push('    rank=same;')
          lines.push('    style=invis;')
          sortedSpouses.forEach(spouse => {
            lines.push(`    ${safeNodeId(spouse)};`)
          })
          lines.push(`    ${safeNodeId(marriageNodeId)};`)
          lines.push('  }')
          
          // Use sortedSpouses order directly (already sorted by gender and parent priority)
          // Add invisible edges with weight to enforce left-to-right ordering
          for (let i = 0; i < sortedSpouses.length - 1; i++) {
            const currentNode = sortedSpouses[i]
            const nextNode = sortedSpouses[i + 1]
            if (currentNode && nextNode) {
              // Use minlen=0 and weight to suggest ordering without affecting vertical layout
              orderingEdges.push(`  ${safeNodeId(currentNode)} -> ${safeNodeId(nextNode)} [style=invis, constraint=false, weight=100];`)
            }
          }
        }
      }
    })
    
    // Add ordering edges
    if (orderingEdges.length > 0) {
      lines.push('')
      lines.push('  // Ordering edges (invisible, enforce male-left female-right)')
      lines.push(...orderingEdges)
    }

    // Special handling: Keep paternal and maternal relatives on separate sides
    // PATERNAL relatives (father + his siblings) on LEFT
    // MATERNAL relatives (mother + her siblings) on RIGHT

    // Find the grandparent marriages that produced the center person's parents
    let maternalGrandparentMarriage: string | null = null
    let paternalGrandparentMarriage: string | null = null

    edges.forEach(edge => {
      if (edge.type === 'child') {
        if (edge.to === centerPersonMotherHandle) {
          maternalGrandparentMarriage = edge.from
        }
        if (edge.to === centerPersonFatherHandle) {
          paternalGrandparentMarriage = edge.from
        }
      }
    })

    // Collect maternal relatives (mother + her siblings from maternal grandparents)
    const maternalGroup = new Set<string>()
    if (centerPersonMotherHandle) {
      const motherInGraph = nodes.some(n => n.id === centerPersonMotherHandle)
      if (motherInGraph) {
        maternalGroup.add(centerPersonMotherHandle)
      }
    }
    if (maternalGrandparentMarriage) {
      const children = marriageToChildren.get(maternalGrandparentMarriage) || []
      children.forEach(child => {
        // Don't include the center person themselves
        if (child !== centerPersonNode?.id) {
          maternalGroup.add(child)
        }
      })
    }

    // Collect paternal relatives (father + his siblings from paternal grandparents)
    const paternalGroup = new Set<string>()
    if (centerPersonFatherHandle) {
      const fatherInGraph = nodes.some(n => n.id === centerPersonFatherHandle)
      if (fatherInGraph) {
        paternalGroup.add(centerPersonFatherHandle)
      }
    }
    if (paternalGrandparentMarriage) {
      const children = marriageToChildren.get(paternalGrandparentMarriage) || []
      children.forEach(child => {
        // Don't include the center person themselves
        if (child !== centerPersonNode?.id) {
          paternalGroup.add(child)
        }
      })
    }

    // Create separate subgraphs for paternal and maternal groups at the same rank
    // Order: [Paternal group (LEFT)] -> [Maternal group (RIGHT)]
    if (maternalGroup.size > 0 || paternalGroup.size > 0) {
      // Sort each group internally by gender then age
      const sortedPaternal = sortPeopleByGenderAndAge(Array.from(paternalGroup), false)
      const sortedMaternal = sortPeopleByGenderAndAge(Array.from(maternalGroup), false)

      // Move father to front of paternal group
      if (centerPersonFatherHandle && sortedPaternal.includes(centerPersonFatherHandle)) {
        const idx = sortedPaternal.indexOf(centerPersonFatherHandle)
        if (idx > 0) {
          sortedPaternal.splice(idx, 1)
          sortedPaternal.unshift(centerPersonFatherHandle)
        }
      }

      // Move mother to front of maternal group
      if (centerPersonMotherHandle && sortedMaternal.includes(centerPersonMotherHandle)) {
        const idx = sortedMaternal.indexOf(centerPersonMotherHandle)
        if (idx > 0) {
          sortedMaternal.splice(idx, 1)
          sortedMaternal.unshift(centerPersonMotherHandle)
        }
      }

      // Combine: paternal group (LEFT) then maternal group (RIGHT)
      const fullParentGen = [...sortedPaternal, ...sortedMaternal]

      lines.push('')
      lines.push('  // Parent generation subgraph (paternal on LEFT, maternal on RIGHT)')
      lines.push(`  subgraph cluster_parent_gen {`)
      lines.push('    rank=same;')
      lines.push('    style=invis;')
      fullParentGen.forEach(p => {
        lines.push(`    ${safeNodeId(p)};`)
      })
      lines.push('  }')

      // Add invisible ordering edges to enforce left-to-right ordering
      lines.push('  // Parent generation ordering: paternal relatives (father first), then maternal relatives (mother first)')
      for (let i = 0; i < fullParentGen.length - 1; i++) {
        const currentNode = fullParentGen[i]
        const nextNode = fullParentGen[i + 1]
        if (currentNode && nextNode) {
          lines.push(`  ${safeNodeId(currentNode)} -> ${safeNodeId(nextNode)} [style=invis, constraint=false, weight=200];`)
        }
      }
    }

    lines.push('')
    lines.push('  // Spouse relationships (horizontal, connect parents to marriage node)')
    
    edges.forEach(edge => {
      if (edge.type === 'spouse') {
        lines.push(`  ${safeNodeId(edge.from)} -> ${safeNodeId(edge.to)} [dir=none, style=bold, color=red, constraint=false];`)
      }
    })

    lines.push('')
    lines.push('  // Child relationships (vertical, define hierarchy from marriage to children)')
    
    edges.forEach(edge => {
      if (edge.type === 'child') {
        lines.push(`  ${safeNodeId(edge.from)} -> ${safeNodeId(edge.to)} [dir=forward, weight=2];`)
      }
    })

    lines.push('}')

    return lines.join('\n')
  }

  // Render graph with D3
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return

    const svg = d3.select(svgRef.current)
    const container = containerRef.current
    const { width, height } = container.getBoundingClientRect()

    // Clear previous content
    svg.selectAll('*').remove()

    // Create main group for transformations
    const g = svg.append('g').attr('id', 'chart-content')

    // Set up zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString())
      })

    svg.call(zoom)

    // Separate person nodes and marriage nodes
    const personNodes = nodes.filter(n => !n.isMarriageNode && n.person)
    const marriageNodesList = nodes.filter(n => n.isMarriageNode)

    // Calculate marriage node positions as midpoint between spouses
    // and reorder spouses (males left, females right)
    const marriagePositions = new Map<string, { x: number; y: number }>()
    const spouseConnections = new Map<string, string[]>()  // marriageNodeId -> [spouseIds]
    
    // Build spouse connections map
    edges.forEach(edge => {
      if (edge.type === 'spouse') {
        const spouses = spouseConnections.get(edge.to) || []
        spouses.push(edge.from)
        spouseConnections.set(edge.to, spouses)
      }
    })
    
    // Calculate midpoint for each marriage node
    marriageNodesList.forEach(marriageNode => {
      const spouseIds = spouseConnections.get(marriageNode.id) || []
      const spouseNodes = spouseIds
        .map(id => nodes.find(n => n.id === id))
        .filter((n): n is RelationshipNode => n !== undefined && n.person !== null)
      
      if (spouseNodes.length >= 2) {
        // Sort spouses: males (gender=1) on left, females (gender=0) on right
        spouseNodes.sort((a, b) => {
          const genderA = a.person?.gender ?? 2
          const genderB = b.person?.gender ?? 2
          // Males (1) should have lower x (left), females (0) higher x (right)
          if (genderA === 1 && genderB === 0) return -1
          if (genderA === 0 && genderB === 1) return 1
          return 0
        })
        
        // Calculate midpoint between all spouses
        const avgX = spouseNodes.reduce((sum, n) => sum + n.x, 0) / spouseNodes.length
        const avgY = spouseNodes.reduce((sum, n) => sum + n.y, 0) / spouseNodes.length
        marriagePositions.set(marriageNode.id, { x: avgX, y: avgY })
      } else if (spouseNodes.length === 1 && spouseNodes[0]) {
        // Single parent - position marriage node below the parent
        marriagePositions.set(marriageNode.id, { 
          x: spouseNodes[0]!.x, 
          y: spouseNodes[0]!.y + 40 
        })
      } else {
        // Fallback to Graphviz position
        marriagePositions.set(marriageNode.id, { x: marriageNode.x, y: marriageNode.y })
      }
    })

    // Fix spouse positions: ensure males are on the left, females on the right
    // Also prioritize home person's parents (father left, mother right)
    const centerNode = nodes.find(n => n.person?.gramps_id === personId)
    const parentFamily = centerNode?.person?.extended?.primary_parent_family
    const homeFatherRef = (parentFamily as any)?.father || (parentFamily as any)?.father_handle || null
    const homeMotherRef = (parentFamily as any)?.mother || (parentFamily as any)?.mother_handle || null
    
    // Find actual handles for home person's parents
    const findHandle = (ref: string | null): string | null => {
      if (!ref) return null
      const byHandle = nodes.find(n => n.id === ref)
      if (byHandle) return byHandle.id
      const byGrampsId = nodes.find(n => n.person?.gramps_id === ref)
      if (byGrampsId) return byGrampsId.id
      return null
    }
    const homeFatherHandle = findHandle(homeFatherRef)
    const homeMotherHandle = findHandle(homeMotherRef)
    
    spouseConnections.forEach((spouseIds, _marriageNodeId) => {
      if (spouseIds.length >= 2) {
        const spouseNodesList = spouseIds
          .map(id => nodes.find(n => n.id === id))
          .filter((n): n is RelationshipNode => n !== undefined && n.person !== null)
        
        if (spouseNodesList.length >= 2) {
          // Determine correct order: males left, females right
          // For home person's parents: father first, mother second
          const isHomeParentMarriage = spouseIds.includes(homeFatherHandle || '') ||
                                       spouseIds.includes(homeMotherHandle || '')

          // Sort to get correct order: males (father) on LEFT, females (mother) on RIGHT
          const sortedSpouses = [...spouseNodesList].sort((a, b) => {
            // Home person's father should be first (LEFT)
            if (isHomeParentMarriage) {
              if (a.id === homeFatherHandle) return -1
              if (b.id === homeFatherHandle) return 1
              if (a.id === homeMotherHandle) return 1
              if (b.id === homeMotherHandle) return -1
            }

            // Otherwise sort by gender (males left)
            const genderA = a.person?.gender ?? 2
            const genderB = b.person?.gender ?? 2
            if (genderA === 1 && genderB === 0) return -1
            if (genderA === 0 && genderB === 1) return 1
            return 0
          })
          
          // Get current x positions and sort them
          const xPositions = spouseNodesList.map(n => n.x).sort((a, b) => a - b)
          
          // Assign x positions in correct order (leftmost x to first spouse, etc.)
          sortedSpouses.forEach((spouse, idx) => {
            if (xPositions[idx] !== undefined) {
              spouse.x = xPositions[idx]!
            }
          })
        }
      }
    })
    
    // Recalculate marriage positions after position swap
    marriageNodesList.forEach(marriageNode => {
      const spouseIds = spouseConnections.get(marriageNode.id) || []
      const spouseNodesList = spouseIds
        .map(id => nodes.find(n => n.id === id))
        .filter((n): n is RelationshipNode => n !== undefined && n.person !== null)
      
      if (spouseNodesList.length >= 2) {
        const avgX = spouseNodesList.reduce((sum, n) => sum + n.x, 0) / spouseNodesList.length
        const avgY = spouseNodesList.reduce((sum, n) => sum + n.y, 0) / spouseNodesList.length
        marriagePositions.set(marriageNode.id, { x: avgX, y: avgY })
      }
    })

    // Draw spouse edges (red lines from each spouse to marriage node)
    edges.forEach((edge) => {
      if (edge.type === 'spouse') {
        const fromNode = nodes.find(n => n.id === edge.from)
        const marriagePos = marriagePositions.get(edge.to)

        if (fromNode && marriagePos) {
          g.append('line')
            .attr('x1', fromNode.x)
            .attr('y1', fromNode.y)
            .attr('x2', marriagePos.x)
            .attr('y2', marriagePos.y)
            .attr('stroke', '#ef4444')
            .attr('stroke-width', 3)
            .attr('stroke-opacity', 0.8)
        }
      }
    })

    // Draw child edges (gray lines from marriage node to children)
    edges.forEach((edge) => {
      if (edge.type === 'child') {
        const marriagePos = marriagePositions.get(edge.from)
        const toNode = nodes.find(n => n.id === edge.to)

        if (marriagePos && toNode) {
          g.append('line')
            .attr('x1', marriagePos.x)
            .attr('y1', marriagePos.y)
            .attr('x2', toNode.x)
            .attr('y2', toNode.y)
            .attr('stroke', '#6b7280')
            .attr('stroke-width', 2)
            .attr('stroke-opacity', 0.8)
        }
      }
    })

    // Draw marriage nodes (small red circles) at calculated positions
    marriageNodesList.forEach(node => {
      const pos = marriagePositions.get(node.id) || { x: node.x, y: node.y }
      g.append('circle')
        .attr('cx', pos.x)
        .attr('cy', pos.y)
        .attr('r', 8)
        .attr('fill', '#ef4444')
        .attr('stroke', 'white')
        .attr('stroke-width', 2)
    })

    // Draw person nodes
    const nodeGroups = g.selectAll('.node')
      .data(personNodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    // Render person boxes
    const treeSettings = { ...getTreeSettings(), ...settings }
    nodeGroups.each(function(d) {
      const nodeSelection = d3.select(this)
      if (d.person) {
        // Check if this person is a parent of the home person
        const isParent = d.id === homeFatherHandle || d.id === homeMotherHandle
        renderPersonBox(nodeSelection, d.person, treeSettings, onPersonSelect, personId, isParent)
      }
    })

    // Calculate bounds and center
    const minX = Math.min(...nodes.map(n => n.x))
    const maxX = Math.max(...nodes.map(n => n.x))
    const minY = Math.min(...nodes.map(n => n.y))
    const maxY = Math.max(...nodes.map(n => n.y))

    const graphWidth = maxX - minX + 400
    const graphHeight = maxY - minY + 200
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2

    const scale = Math.min(width / graphWidth, height / graphHeight, 1)
    const translateX = width / 2 - centerX * scale
    const translateY = height / 2 - centerY * scale

    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(translateX, translateY)
        .scale(scale)
    )
  }, [nodes, edges, onPersonSelect, settings, personId])

  // Render person box
  function renderPersonBox(
    g: d3.Selection<any, any, any, any>,
    person: PersonNode,
    _settings: any,
    onSelect?: (id: string) => void,
    centerPersonId?: string,
    isParent?: boolean
  ) {
    const { boxWidth, boxHeight } = DEFAULT_DIMENSIONS
    const isCenter = person.gramps_id === centerPersonId

    // Determine box styling based on role
    // Parents of home person get special gold/amber styling to stand out
    let fillColor = 'white'
    let strokeColor = '#e5e7eb'
    let strokeWidth = 1

    if (isCenter) {
      fillColor = '#dbeafe'  // Light blue for home person
      strokeColor = '#3b82f6'
      strokeWidth = 2
    } else if (isParent) {
      fillColor = '#fef3c7'  // Light amber/gold for parents
      strokeColor = '#f59e0b'  // Amber border
      strokeWidth = 2
    }

    // Gender color border
    g.append('rect')
      .attr('x', -boxWidth / 2)
      .attr('y', -boxHeight / 2)
      .attr('width', 24)
      .attr('height', boxHeight)
      .attr('rx', 8)
      .attr('fill', () => {
        if (person.gender === 1) return '#6B7FD7'
        if (person.gender === 0) return '#FFB6C1'
        return '#999999'
      })

    // Main box
    g.append('rect')
      .attr('x', -boxWidth / 2 + 20)
      .attr('y', -boxHeight / 2)
      .attr('width', boxWidth - 20)
      .attr('height', boxHeight)
      .attr('rx', 8)
      .attr('fill', fillColor)
      .attr('stroke', strokeColor)
      .attr('stroke-width', strokeWidth)
      .style('cursor', 'pointer')
      .on('click', () => {
        if (onSelect && person.gramps_id) {
          onSelect(person.gramps_id)
        }
      })

    // Text
    const textX = -boxWidth / 2 + 30
    const name = getPersonName(person)
    const nameParts = name.split(', ')

    g.append('text')
      .attr('x', textX)
      .attr('y', -12)
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-size', '13px')
      .attr('font-weight', 500)
      .attr('fill', '#111827')
      .text(nameParts[0] || '(Unknown)')

    if (nameParts[1]) {
      g.append('text')
        .attr('x', textX)
        .attr('y', 2)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '13px')
        .attr('font-weight', 500)
        .attr('fill', '#111827')
        .text(nameParts[1])
    }

    g.append('text')
      .attr('x', textX)
      .attr('y', 16)
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-size', '11px')
      .attr('font-weight', 350)
      .attr('fill', '#6b7280')
      .text(person.gramps_id)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[600px] text-muted-foreground">
        <p>Loading relationship graph...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[600px] text-red-500">
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="w-full h-[600px] relative">
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        className="cursor-move"
        style={{ background: '#fafafa' }}
      />
    </div>
  )
}