'use client'

import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, TreeNode, DEFAULT_DIMENSIONS } from '../base/types'
import { getTreeSettings } from '@/app/(main)/tree/components/TreeSettings'
import { getTreePeople } from '@/lib/api/tree'
import { buildAncestorTree, getPersonByGrampsId } from '../utils/tree-builder'

export function AncestorTree({ personId, onPersonSelect, settings }: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [treeData, setTreeData] = useState<TreeNode | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load tree data
  useEffect(() => {
    const loadTreeData = async () => {
      if (!personId) return

      setLoading(true)
      setError(null)

      try {
        const treeSettings = { ...getTreeSettings(), ...settings }
        const people = await getTreePeople(
          personId,
          treeSettings.maxAncestorGenerations,
          1, // We need at least 1 descendant generation to get the root person
          'en'
        )

        if (people.length === 0) {
          setError('No data found for this person')
          return
        }

        console.log('Fetched people for tree:', people.length, 'people')
        console.log('Sample person data:', people[0])

        // Find the root person
        const rootPerson = getPersonByGrampsId(people, personId)
        if (!rootPerson) {
          setError('Person not found')
          return
        }

        console.log('Root person:', rootPerson)
        console.log('Root person extended data:', rootPerson.extended)

        // Build the ancestor tree
        const tree = buildAncestorTree(
          people,
          rootPerson.handle,
          0,
          treeSettings.maxAncestorGenerations,
          new Set(),
          '' // Base URL for images
        )

        console.log('Built tree structure:', tree)

        setTreeData(tree)
      } catch (err) {
        console.error('Error loading tree data:', err)
        setError('Failed to load tree data')
      } finally {
        setLoading(false)
      }
    }

    loadTreeData()
  }, [personId, settings])

  // Render tree with D3
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || !treeData) return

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

    // Create D3 hierarchy
    const root = d3.hierarchy(treeData)
    const treeSettings = { ...getTreeSettings(), ...settings }

    // Calculate tree layout
    const treeLayout = d3.tree<TreeNode>()
      .nodeSize([
        DEFAULT_DIMENSIONS.boxHeight + DEFAULT_DIMENSIONS.gapY,
        DEFAULT_DIMENSIONS.boxWidth + DEFAULT_DIMENSIONS.gapX,
      ])
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.2))

    // Apply layout
    treeLayout(root)

    // Adjust coordinates for left-to-right layout
    root.descendants().forEach((d) => {
      const temp = d.x
      d.x = d.y
      d.y = temp
    })

    // Create links (connections between nodes)
    const link = g
      .selectAll('.link')
      .data(root.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('fill', 'none')
      .attr('stroke', 'var(--muted-foreground)')
      .attr('stroke-width', 1)
      .attr('stroke-opacity', 0.4)
      .attr('d', d3.linkHorizontal<any, any>()
        .x(d => d.x)
        .y(d => d.y)
      )

    // Create nodes
    const node = g
      .selectAll('.node')
      .data(root.descendants())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => `translate(${d.x},${d.y})`)

    // Render person boxes
    node.each(function(d) {
      const nodeSelection = d3.select(this)
      renderPersonBox(nodeSelection, d.data, treeSettings, onPersonSelect)
    })

    // Center the tree
    const bounds = g.node()?.getBBox()
    if (bounds) {
      const fullWidth = bounds.width + DEFAULT_DIMENSIONS.padding * 2
      const fullHeight = bounds.height + DEFAULT_DIMENSIONS.padding * 2
      const midX = bounds.x + bounds.width / 2
      const midY = bounds.y + bounds.height / 2

      const scale = Math.min(width / fullWidth, height / fullHeight, 1)
      const translate = [width / 2 - scale * midX, height / 2 - scale * midY]

      svg.call(
        zoom.transform,
        d3.zoomIdentity
          .translate(translate[0], translate[1])
          .scale(scale)
      )
    }
  }, [treeData, onPersonSelect, settings])

  // Render person box helper
  function renderPersonBox(
    g: d3.Selection<any, any, any, any>,
    node: TreeNode,
    settings: any,
    onSelect?: (id: string) => void
  ) {
    const { boxWidth, boxHeight, imageRadius } = DEFAULT_DIMENSIONS

    // Gender color border
    g.append('rect')
      .attr('x', -boxWidth / 2)
      .attr('y', -boxHeight / 2)
      .attr('width', 24)
      .attr('height', boxHeight)
      .attr('rx', 8)
      .attr('fill', () => {
        if (node.gender === 1) return '#6B7FD7' // Male
        if (node.gender === 0) return '#FFB6C1' // Female
        return '#999999' // Unknown
      })

    // Main box
    g.append('rect')
      .attr('x', -boxWidth / 2 + 20)
      .attr('y', -boxHeight / 2)
      .attr('width', boxWidth - 20)
      .attr('height', boxHeight)
      .attr('rx', 8)
      .attr('fill', 'white')
      .attr('stroke', '#e5e7eb')
      .attr('stroke-width', 1)
      .style('cursor', 'pointer')
      .on('click', () => {
        if (onSelect && node.gramps_id) {
          onSelect(node.gramps_id)
        }
      })

    // Add text
    const textX = -boxWidth / 2 + 30
    const nameFormat = settings.nameDisplayFormat || 'surname-first'

    // Name lines
    const nameParts = node.name.split(', ')
    if (nameFormat === 'surname-first') {
      // Line 1: Surname
      g.append('text')
        .attr('x', textX)
        .attr('y', -12)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '13px')
        .attr('font-weight', 500)
        .attr('fill', '#111827')
        .text(nameParts[0] || '(Unknown)')

      // Line 2: Given name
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
    } else {
      // Given name first format
      const givenFirst = node.name.split(' ')
      g.append('text')
        .attr('x', textX)
        .attr('y', -12)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '13px')
        .attr('font-weight', 500)
        .attr('fill', '#111827')
        .text(givenFirst[0] || '(Unknown)')

      if (givenFirst.length > 1) {
        g.append('text')
          .attr('x', textX)
          .attr('y', 2)
          .attr('font-family', 'Inter, sans-serif')
          .attr('font-size', '13px')
          .attr('font-weight', 500)
          .attr('fill', '#111827')
          .text(givenFirst.slice(1).join(' '))
      }
    }

    // Birth date
    if (node.birth) {
      g.append('text')
        .attr('x', textX)
        .attr('y', 16)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '11px')
        .attr('font-weight', 350)
        .attr('fill', '#6b7280')
        .text(`* ${node.birth}`)
    }

    // Death date
    if (node.death) {
      g.append('text')
        .attr('x', textX)
        .attr('y', 28)
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '11px')
        .attr('font-weight', 350)
        .attr('fill', '#6b7280')
        .text(`† ${node.death}`)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[600px] text-muted-foreground">
        <p>Loading ancestor tree...</p>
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