'use client'

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import type { ChartNode, TreeChartOptions } from '@/lib/charts/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useChartDimensions } from '@/hooks/use-chart'
import { t } from '@/lib/i18n'

interface TreeChartProps {
  data: ChartNode
  options?: TreeChartOptions
  className?: string
}

export function TreeChart({ data, options = {}, className }: TreeChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const dimensions = useChartDimensions(containerRef)

  const {
    direction = 'vertical',
    maxGenerations = 4,
    nodeRadius = 6,
    levelHeight = 120,
    colors = {
      male: '#64b5f6',
      female: '#ef9a9a',
      unknown: '#bdbdbd',
    },
  } = options

  useEffect(() => {
    if (!svgRef.current || !data) return

    // Clear previous chart
    d3.select(svgRef.current).selectAll('*').remove()

    const { width, height } = dimensions

    // Create SVG
    const svg = d3
      .select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(40, 40)`)

    // Create tree layout
    const treeLayout = d3
      .tree<ChartNode>()
      .size(direction === 'vertical' ? [width - 80, height - 80] : [height - 80, width - 80])

    // Create hierarchy
    const root = d3.hierarchy(data)
    const treeData = treeLayout(root)

    // Filter by max generations
    const nodes = treeData.descendants().filter((d) => d.depth < maxGenerations)
    const links = treeData.links().filter((l) => l.target.depth < maxGenerations)

    // Draw links
    svg
      .selectAll('path.link')
      .data(links)
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('d', (d) => {
        const source =
          direction === 'vertical' ? [d.source.x, d.source.y] : [d.source.y, d.source.x]
        const target =
          direction === 'vertical' ? [d.target.x, d.target.y] : [d.target.y, d.target.x]

        return `M${source[0]},${source[1]} L${target[0]},${target[1]}`
      })
      .attr('fill', 'none')
      .attr('stroke', 'hsl(var(--border))')
      .attr('stroke-width', 2)

    // Draw nodes
    const node = svg
      .selectAll('g.node')
      .data(nodes)
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', (d) =>
        direction === 'vertical' ? `translate(${d.x},${d.y})` : `translate(${d.y},${d.x})`
      )
      .style('cursor', 'pointer')

    // Add circles
    node
      .append('circle')
      .attr('r', nodeRadius)
      .attr('fill', (d) => {
        const person = d.data as ChartNode
        if (person.gender === 1) return colors.male || '#64b5f6'
        if (person.gender === 0) return colors.female || '#ef9a9a'
        return colors.unknown || '#bdbdbd'
      })
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .on('mouseover', function () {
        d3.select(this).attr('r', nodeRadius * 1.5)
      })
      .on('mouseout', function () {
        d3.select(this).attr('r', nodeRadius)
      })

    // Add labels
    node
      .append('text')
      .attr('dy', nodeRadius + 15)
      .attr('text-anchor', 'middle')
      .attr('font-size', '11px')
      .attr('fill', 'hsl(var(--foreground))')
      .text((d) => {
        const person = d.data as ChartNode
        return person.name || t('Unknown')
      })

    // Add hover titles
    node.append('title').text((d) => {
      const person = d.data as ChartNode
      const birth = person.birth ? ` (b. ${person.birth})` : ''
      const death = person.death ? ` (d. ${person.death})` : ''
      return `${person.name || t('Unknown')}${birth}${death}`
    })

    // Cleanup
    return () => {
      d3.select(svgRef.current).selectAll('*').remove()
    }
  }, [data, dimensions, direction, maxGenerations, nodeRadius, levelHeight, colors])

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{t('Family Tree')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={containerRef} className="h-[600px] w-full overflow-auto">
          <svg ref={svgRef} className="h-full w-full" />
        </div>
      </CardContent>
    </Card>
  )
}
