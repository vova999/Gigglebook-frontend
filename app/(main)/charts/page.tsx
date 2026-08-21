'use client'

import Link from 'next/link'
import { GitBranch, CircleDot, Network, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FanChart } from '@/components/charts/fan-chart'
import { TreeChart } from '@/components/charts/tree-chart'
import type { ChartNode } from '@/lib/charts/types'
import { t } from '@/lib/i18n'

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
        <h1 className="mb-2 text-3xl font-bold tracking-tight">{t('Charts & Visualizations')}</h1>
        <p className="text-muted-foreground">
          {t('Explore your family tree through interactive visual representations')}
        </p>
      </div>

      {/* Chart Types */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CircleDot className="h-5 w-5" />
              {t('Fan Chart')}
            </CardTitle>
            <CardDescription>{t('Circular ancestor view')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/fan">{t('View Chart')}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitBranch className="h-5 w-5" />
              {t('Tree Chart')}
            </CardTitle>
            <CardDescription>{t('Hierarchical family tree')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/tree">{t('View Chart')}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Network className="h-5 w-5" />
              {t('Relationship')}
            </CardTitle>
            <CardDescription>{t('Connection between two people')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/relationship">{t('View Chart')}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-accent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-5 w-5" />
              {t('Hourglass')}
            </CardTitle>
            <CardDescription>{t('Ancestors and descendants')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/charts/hourglass">{t('View Chart')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Preview: Fan Chart */}
      <div>
        <h2 className="mb-4 text-2xl font-semibold">{t('Fan Chart Preview')}</h2>
        <FanChart data={mockFamilyTree} options={{ generations: 3 }} />
      </div>

      {/* Preview: Tree Chart */}
      <div>
        <h2 className="mb-4 text-2xl font-semibold">{t('Tree Chart Preview')}</h2>
        <TreeChart data={mockFamilyTree} options={{ maxGenerations: 3 }} />
      </div>

      {/* Info */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="text-sm text-blue-900 dark:text-blue-100">
            <strong>{t('Tip:')}</strong> {t('Click on any chart type above to view it full-screen. Charts are interactive - hover over nodes to see more information.')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
