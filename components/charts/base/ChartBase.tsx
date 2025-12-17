'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import * as d3 from 'd3'
import { TreeNode, ChartDimensions, TreeSettings } from './types'

interface ChartBaseProps {
  data: TreeNode | null
  onPersonSelect?: (personId: string) => void
  settings?: Partial<TreeSettings>
  dimensions?: ChartDimensions
  className?: string
}

export function ChartBase({
  data,
  onPersonSelect,
  settings,
  dimensions,
  className = '',
}: ChartBaseProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 })

  // Update container size on resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect()
        setContainerSize({ width, height })
      }
    }

    updateSize()
    const resizeObserver = new ResizeObserver(updateSize)

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    return () => {
      resizeObserver.disconnect()
    }
  }, [])

  // Set up SVG with zoom and pan
  useEffect(() => {
    if (!svgRef.current || !data) return

    const svg = d3.select(svgRef.current)

    // Clear previous content
    svg.selectAll('*').remove()

    // Create main group for transformations
    const g = svg.append('g')
      .attr('id', 'chart-content')

    // Set up zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform.toString())
      })

    svg.call(zoom)

    // Center the view initially
    const initialTransform = d3.zoomIdentity
      .translate(containerSize.width / 2, containerSize.height / 2)
      .scale(1)

    svg.call(zoom.transform, initialTransform)

    return () => {
      svg.on('.zoom', null) // Clean up zoom listener
    }
  }, [data, containerSize])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!svgRef.current) return

    const svg = d3.select(svgRef.current)
    const zoom = d3.zoom<SVGSVGElement, unknown>()

    switch (event.key) {
      case '+':
      case '=':
        svg.transition().call(zoom.scaleBy, 1.2)
        break
      case '-':
      case '_':
        svg.transition().call(zoom.scaleBy, 0.8)
        break
      case '0':
        // Reset zoom
        const initialTransform = d3.zoomIdentity
          .translate(containerSize.width / 2, containerSize.height / 2)
          .scale(1)
        svg.transition().call(zoom.transform, initialTransform)
        break
      case 'ArrowLeft':
        svg.transition().call(zoom.translateBy, 50, 0)
        break
      case 'ArrowRight':
        svg.transition().call(zoom.translateBy, -50, 0)
        break
      case 'ArrowUp':
        svg.transition().call(zoom.translateBy, 0, 50)
        break
      case 'ArrowDown':
        svg.transition().call(zoom.translateBy, 0, -50)
        break
    }
  }, [containerSize])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>Loading tree data...</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className={`w-full h-full ${className}`}>
      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        className="cursor-move"
        style={{ background: 'var(--background)' }}
      />
    </div>
  )
}

// Export utility function for rendering person boxes
export function renderPersonBox(
  g: d3.Selection<SVGGElement, TreeNode, SVGGElement, unknown>,
  dimensions: ChartDimensions,
  settings?: Partial<TreeSettings>,
  onPersonSelect?: (personId: string) => void
) {
  const { boxWidth, boxHeight, imageRadius } = dimensions

  // Main box container
  const box = g.append('g')
    .attr('class', 'person-box')
    .style('cursor', 'pointer')
    .on('click', (event, d) => {
      event.stopPropagation()
      if (onPersonSelect && d.gramps_id) {
        onPersonSelect(d.gramps_id)
      }
    })

  // Gender color border
  box.append('rect')
    .attr('x', -boxWidth / 2)
    .attr('y', -boxHeight / 2)
    .attr('width', 24)
    .attr('height', boxHeight)
    .attr('rx', 8)
    .attr('fill', d => {
      if (d.gender === 1) return 'var(--color-boy, #6B7FD7)'
      if (d.gender === 0) return 'var(--color-girl, #FFB6C1)'
      return 'var(--muted)'
    })

  // Main box rectangle
  box.append('rect')
    .attr('x', -boxWidth / 2 + 20)
    .attr('y', -boxHeight / 2)
    .attr('width', boxWidth - 20)
    .attr('height', boxHeight)
    .attr('rx', 8)
    .attr('fill', 'var(--card)')
    .attr('stroke', 'var(--border)')
    .attr('stroke-width', 1)

  // Profile image (if available)
  const hasImage = d => d.imageUrl && settings?.maxImagesDisplayed && settings.maxImagesDisplayed > 0

  box.filter(hasImage)
    .append('circle')
    .attr('cx', -boxWidth / 2 + 20 + imageRadius)
    .attr('cy', 0)
    .attr('r', imageRadius)
    .attr('fill', d => `url(#image-${d.handle})`)
    .attr('stroke', 'var(--border)')
    .attr('stroke-width', 2)

  // Define image pattern
  g.filter(hasImage)
    .append('defs')
    .append('pattern')
    .attr('id', d => `image-${d.handle}`)
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', 1)
    .attr('height', 1)
    .append('image')
    .attr('xlink:href', d => d.imageUrl || '')
    .attr('width', imageRadius * 2)
    .attr('height', imageRadius * 2)
    .attr('preserveAspectRatio', 'xMidYMid slice')

  // Text content
  const textX = hasImage ? -boxWidth / 2 + 20 + imageRadius * 2 + 10 : -boxWidth / 2 + 30
  const textGroup = box.append('g')
    .attr('transform', `translate(${textX}, 0)`)

  // Name (line 1 and 2)
  const nameFormat = settings?.nameDisplayFormat || 'surname-first'

  textGroup.append('text')
    .attr('x', 0)
    .attr('y', -12)
    .attr('font-family', 'Inter, sans-serif')
    .attr('font-size', '13px')
    .attr('font-weight', 500)
    .attr('fill', 'var(--foreground)')
    .text(d => {
      if (nameFormat === 'surname-first') {
        // Try to get surname from various locations
        const surname = d.data.primary_name?.surname_list?.[0]?.surname ||
                       d.data.profile?.name_surname ||
                       ''
        return surname || '(Unknown)'
      } else {
        const given = d.data.primary_name?.first_name ||
                     d.data.profile?.name_given ||
                     ''
        return given || '(Unknown)'
      }
    })

  textGroup.append('text')
    .attr('x', 0)
    .attr('y', 2)
    .attr('font-family', 'Inter, sans-serif')
    .attr('font-size', '13px')
    .attr('font-weight', 500)
    .attr('fill', 'var(--foreground)')
    .text(d => {
      if (nameFormat === 'surname-first') {
        const given = d.data.primary_name?.first_name ||
                     d.data.profile?.name_given ||
                     ''
        return given || ''
      } else {
        const surname = d.data.primary_name?.surname_list?.[0]?.surname ||
                       d.data.profile?.name_surname ||
                       ''
        return surname || ''
      }
    })

  // Birth date (line 3)
  if (box.datum().birth) {
    textGroup.append('text')
      .attr('x', 0)
      .attr('y', 16)
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-size', '11px')
      .attr('font-weight', 350)
      .attr('fill', 'var(--muted-foreground)')
      .text(d => `* ${d.birth}`)
  }

  // Death date (line 4)
  if (box.datum().death) {
    textGroup.append('text')
      .attr('x', 0)
      .attr('y', 28)
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-size', '11px')
      .attr('font-weight', 350)
      .attr('fill', 'var(--muted-foreground)')
      .text(d => `† ${d.death}`)
  }

  // Children indicator triangle
  const hasHiddenChildren = d => d._children && d._children.length > 0

  box.filter(hasHiddenChildren)
    .append('path')
    .attr('d', 'M 0,-5 L 5,5 L -5,5 Z')
    .attr('transform', `translate(${boxWidth / 2 - 10}, ${boxHeight / 2 - 10})`)
    .attr('fill', 'var(--muted-foreground)')

  return box
}