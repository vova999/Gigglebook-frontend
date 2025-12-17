'use client'

import Link from 'next/link'
import { GitBranch, CircleDot, Network, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FanChart } from '@/components/charts/fan-chart'
import { TreeChart } from '@/components/charts/tree-chart'
import type { ChartNode } from '@/lib/charts/types'

// Mock family tree data
const mockFamilyTree: ChartNode = {
  id: 'person001',
  name: 'John Smith',
  handle: 'person001',
  gender: 1,
  birth: '1950',
  death: '2020',
  children: [
    {
      id: 'person002',
      name: 'Mary Smith',
      handle: 'person002',
      gender: 0,
      birth: '1975',
      children: [
        {
          id: 'person005',
          name: 'Sarah Johnson',
          handle: 'person005',
          gender: 0,
          birth: '2000',
        },
        {
          id: 'person006',
          name: 'Tom Johnson',
          handle: 'person006',
          gender: 1,
          birth: '2002',
        },
      ],
    },
    {
      id: 'person003',
      name: 'Robert Smith',
      handle: 'person003',
      gender: 1,
      birth: '1977',
      children: [
        {
          id: 'person007',
          name: 'Emily Smith',
          handle: 'person007',
          gender: 0,
          birth: '2005',
        },
      ],
    },
    {
      id: 'person004',
      name: 'Jennifer Smith',
      handle: 'person004',
      gender: 0,
      birth: '1980',
    },
  ],
}

export default function ChartsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="mb-2 text-3xl font-bold tracking-tight">Charts & Visualizations</h1>
        <p className="text-muted-foreground">
          Explore your family tree through interactive visual representations
        </p>
      </div>

      {/* Chart Types */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CircleDot className="h-5 w-5" />
              Fan Chart
            </CardTitle>
            <CardDescription>Circular ancestor view</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/fan">View Chart</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitBranch className="h-5 w-5" />
              Tree Chart
            </CardTitle>
            <CardDescription>Hierarchical family tree</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/tree">View Chart</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Network className="h-5 w-5" />
              Relationship
            </CardTitle>
            <CardDescription>Connection between two people</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/relationship">View Chart</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-5 w-5" />
              Hourglass
            </CardTitle>
            <CardDescription>Ancestors and descendants</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/hourglass">View Chart</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Preview: Fan Chart */}
      <div>
        <h2 className="mb-4 text-2xl font-semibold">Fan Chart Preview</h2>
        <FanChart data={mockFamilyTree} options={{ generations: 3 }} />
      </div>

      {/* Preview: Tree Chart */}
      <div>
        <h2 className="mb-4 text-2xl font-semibold">Tree Chart Preview</h2>
        <TreeChart data={mockFamilyTree} options={{ maxGenerations: 3 }} />
      </div>

      {/* Info */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="text-sm text-blue-900 dark:text-blue-100">
            <strong>Tip:</strong> Click on any chart type above to view it full-screen. Charts are
            interactive - hover over nodes to see more information.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
