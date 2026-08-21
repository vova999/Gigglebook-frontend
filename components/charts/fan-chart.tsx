'use client'

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import type { ChartNode, FanChartOptions } from '@/lib/charts/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useChartDimensions } from '@/hooks/use-chart'
import { t } from '@/lib/i18n'

interface FanChartProps {
  data: ChartNode
  options?: FanChartOptions
  className?: string
}

export function FanChart({ data, options = {}, className }: FanChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const dimensions = useChartDimensions(containerRef)

  const {
    generations = 5,
    startAngle = 0,
    endAngle = 360,
    nodeRadius = 4,
    colors = {
      male: '#90caf9',
      female: '#f48fb1',
      unknown: '#bdbdbd',
    },
  } = options

  useEffect(() => {
    if (!svgRef.current || !data) return

    // Clear previous chart
    d3.select(svgRef.current).selectAll('*').remove()

    const { width, height } = dimensions
    const radius = Math.min(width, height) / 2 - 50

    // Create SVG
    const svg = d3
      .select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`)

    // Create hierarchy
    const root = d3.hierarchy(data)
    const descendants = root.descendants().filter((d) => d.depth < generations)

    // Calculate angles
    const angleScale = d3
      .scaleLinear()
      .domain([0, descendants.length])
      .range([(startAngle * Math.PI) / 180, (endAngle * Math.PI) / 180])

    // Draw arcs for each generation
    descendants.forEach((d, i) => {
      const angle = angleScale(i)
      const r = (radius / generations) * (d.depth + 1)

      const node = d.data as ChartNode

      // Create arc generator
      const arcGen = d3
        .arc()
        .innerRadius(r - radius / generations / 2)
        .outerRadius(r + radius / generations / 2)
        .startAngle(angle - 0.05)
        .endAngle(angle + 0.05)

      // Generate path
      const pathData = arcGen({
        innerRadius: r - radius / generations / 2,
        outerRadius: r + radius / generations / 2,
        startAngle: angle - 0.05,
        endAngle: angle + 0.05,
      })

      // Color based on gender
      let fillColor = colors.unknown || '#bdbdbd'
      if (node.gender === 1) fillColor = colors.male || '#90caf9'
      if (node.gender === 0) fillColor = colors.female || '#f48fb1'

      svg
        .append('path')
        .attr('d', pathData || '')
        .attr('fill', fillColor)
        .attr('stroke', 'white')
        .attr('stroke-width', 1)
        .attr('opacity', 0.8)
        .style('cursor', 'pointer')
        .on('mouseover', function () {
          d3.select(this).attr('opacity', 1)
        })
        .on('mouseout', function () {
          d3.select(this).attr('opacity', 0.8)
        })
        .append('title')
        .text(node.name || t('Unknown'))
    })

    // Add center circle
    svg
      .append('circle')
      .attr('r', nodeRadius * 2)
      .attr('fill', colors.male || '#90caf9')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)

    // Add center text
    svg
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .text(data.name || '')

    // Cleanup
    return () => {
      d3.select(svgRef.current).selectAll('*').remove()
    }
  }, [data, dimensions, generations, startAngle, endAngle, nodeRadius, colors])

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{t('Fan Chart')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={containerRef} className="h-[600px] w-full">
          <svg ref={svgRef} className="h-full w-full" />
        </div>
      </CardContent>
    </Card>
  )
}
