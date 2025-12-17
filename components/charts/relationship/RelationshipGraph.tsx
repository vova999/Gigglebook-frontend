'use client'

import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { Graphviz } from '@hpcc-js/wasm'
import { BaseChartProps, PersonNode, DEFAULT_DIMENSIONS } from '../base/types'
import { getTreeSettings } from '@/app/(main)/tree/components/TreeSettings'
import { getRelationshipPeople } from '@/lib/api/tree'
import { getPersonByGrampsId, getPersonName } from '../utils/tree-builder'

interface RelationshipNode {
  id: string
  person: PersonNode
  x: number
  y: number
}

interface RelationshipEdge {
  from: string
  to: string
  type: 'parent' | 'marriage' | 'child'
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
        const processedFamilies = new Set<string>()

        // Create nodes for all people
        people.forEach((person) => {
          graphNodes.push({
            id: person.handle,
            person: person,
            x: 0,
            y: 0,
          })
        })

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

            // Create parent-child edges
            if (fatherHandle) {
              graphEdges.push({
                from: fatherHandle,
                to: person.handle,
                type: 'parent',
              })
            }
            if (motherHandle) {
              graphEdges.push({
                from: motherHandle,
                to: person.handle,
                type: 'parent',
              })
            }

            // Create marriage edge between parents
            if (fatherHandle && motherHandle) {
              const marriageKey = [fatherHandle, motherHandle].sort().join('-')
              if (!processedFamilies.has(marriageKey)) {
                graphEdges.push({
                  from: fatherHandle,
                  to: motherHandle,
                  type: 'marriage',
                })
                processedFamilies.add(marriageKey)
              }
            }
          }
        })

        console.log('Relationship graph - nodes:', graphNodes.length, 'edges:', graphEdges.length)

        // Generate DOT notation for Graphviz
        const dotGraph = generateDOT(graphNodes, graphEdges, personId)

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

            // Get the polygon or ellipse element for position
            const polygon = gElement.querySelector('polygon')
            const ellipse = gElement.querySelector('ellipse')
            const text = gElement.querySelector('text')

            if (id) {
              let cx = 0, cy = 0

              if (polygon) {
                // Calculate center from polygon points
                const points = polygon.getAttribute('points') || ''
                const coords = points.trim().split(/\s+/).map(p => {
                  const [x, y] = p.split(',').map(Number)
                  return [x, y]
                })
                if (coords.length > 0) {
                  cx = coords.reduce((sum, [x]) => sum + x, 0) / coords.length
                  cy = coords.reduce((sum, [, y]) => sum + y, 0) / coords.length
                }
              } else if (ellipse) {
                cx = parseFloat(ellipse.getAttribute('cx') || '0')
                cy = parseFloat(ellipse.getAttribute('cy') || '0')
              } else if (text) {
                // Use text position as fallback
                cx = parseFloat(text.getAttribute('x') || '0')
                cy = parseFloat(text.getAttribute('y') || '0')
              }

              const nodeIndex = updatedNodes.findIndex(n => n.id === id)
              if (nodeIndex >= 0) {
                updatedNodes[nodeIndex].x = cx
                updatedNodes[nodeIndex].y = cy
              }
            }
          })

          setNodes(updatedNodes)
          setEdges(graphEdges)
        }
      } catch (err) {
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
    lines.push('  ranksep=1.0;')
    lines.push('  nodesep=0.5;')
    lines.push('  node [shape=box, style=filled, fillcolor=white, width=2.5, height=1.0];')
    lines.push('')

    // Add nodes
    nodes.forEach(node => {
      const person = node.person
      const name = getPersonName(person).replace(/"/g, '\\"')
      const isCenter = person.gramps_id === centerPersonId
      const fillColor = isCenter ? 'lightblue' : 'white'

      lines.push(`  ${safeNodeId(node.id)} [label="${name}\\n${person.gramps_id}", fillcolor="${fillColor}"];`)
    })

    lines.push('')

    // Separate edges by type
    const marriageEdges: string[] = []
    const parentChildEdges: string[] = []

    edges.forEach(edge => {
      if (edge.type === 'marriage') {
        // Marriage edges should be constraint-free (not affect ranking)
        marriageEdges.push(`  ${safeNodeId(edge.from)} -> ${safeNodeId(edge.to)} [dir=none, style=bold, color=red, constraint=false];`)
      } else if (edge.type === 'parent' || edge.type === 'child') {
        // Parent-child edges define the hierarchy
        parentChildEdges.push(`  ${safeNodeId(edge.from)} -> ${safeNodeId(edge.to)} [dir=forward];`)
      }
    })

    lines.push('  // Parent-child relationships (define hierarchy)')
    lines.push(...parentChildEdges)
    lines.push('')
    lines.push('  // Marriage relationships (no hierarchy constraint)')
    lines.push(...marriageEdges)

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

    // Draw edges
    edges.forEach((edge) => {
      const fromNode = nodes.find(n => n.id === edge.from)
      const toNode = nodes.find(n => n.id === edge.to)

      if (fromNode && toNode) {
        g.append('line')
          .attr('x1', fromNode.x)
          .attr('y1', fromNode.y)
          .attr('x2', toNode.x)
          .attr('y2', toNode.y)
          .attr('stroke', edge.type === 'marriage' ? '#ef4444' : '#6b7280')
          .attr('stroke-width', edge.type === 'marriage' ? 3 : 2)
          .attr('stroke-opacity', 0.8)

        // Add marriage indicator circle
        if (edge.type === 'marriage') {
          const midX = (fromNode.x + toNode.x) / 2
          const midY = (fromNode.y + toNode.y) / 2

          g.append('circle')
            .attr('cx', midX)
            .attr('cy', midY)
            .attr('r', 8)
            .attr('fill', '#ef4444')
            .attr('stroke', 'white')
            .attr('stroke-width', 2)
        }
      }
    })

    // Draw nodes
    const nodeGroups = g.selectAll('.node')
      .data(nodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    // Render person boxes
    const treeSettings = { ...getTreeSettings(), ...settings }
    nodeGroups.each(function(d) {
      const nodeSelection = d3.select(this)
      renderPersonBox(nodeSelection, d.person, treeSettings, onPersonSelect, personId)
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
    settings: any,
    onSelect?: (id: string) => void,
    centerPersonId?: string
  ) {
    const { boxWidth, boxHeight } = DEFAULT_DIMENSIONS
    const isCenter = person.gramps_id === centerPersonId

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
      .attr('fill', isCenter ? '#dbeafe' : 'white')
      .attr('stroke', isCenter ? '#3b82f6' : '#e5e7eb')
      .attr('stroke-width', isCenter ? 2 : 1)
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