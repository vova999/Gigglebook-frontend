'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search, Quote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { Badge } from '@/components/ui/badge'
import { usePermission } from '@/contexts/auth-context'
import { useCitations } from '@/hooks/use-citations'
import { useSource } from '@/hooks/use-sources'
import type { Citation } from '@/types/models'
import { t } from '@/lib/i18n'

// Confidence level labels — English keys, translated where they are shown.
const CONFIDENCE_LABELS: Record<number, string> = {
  0: 'Very Low',
  1: 'Low',
  2: 'Normal',
  3: 'High',
  4: 'Very High',
}

// Component to fetch and display source title
function SourceTitle({ handle }: { handle: string }) {
  const { data: source } = useSource(handle)
  if (!source) return <span className="text-muted-foreground">{t('Loading...')}</span>
  return <span>{source.title || source.gramps_id}</span>
}

export default function CitationsPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterConfidence, setFilterConfidence] = useState<string>('all')

  const { data: citations = [], isLoading } = useCitations()

  // Filter citations based on search and confidence
  const filteredCitations = citations.filter((citation: Citation) => {
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch =
        citation.gramps_id.toLowerCase().includes(searchLower) ||
        citation.page?.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    if (filterConfidence !== 'all' && citation.confidence !== parseInt(filterConfidence)) {
      return false
    }

    return true
  })

  const columns: Column<Citation>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (citation) => (
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono text-sm text-muted-foreground">{citation.gramps_id}</span>
        </div>
      ),
    },
    {
      key: 'source_handle',
      title: t('Source'),
      render: (citation) => (
        <div className="max-w-md truncate">
          <SourceTitle handle={citation.source_handle} />
        </div>
      ),
    },
    {
      key: 'page',
      title: t('Page'),
      render: (citation) => (
        <span className="text-sm">
          {citation.page || <span className="text-muted-foreground">-</span>}
        </span>
      ),
    },
    {
      key: 'confidence',
      title: t('Confidence'),
      render: (citation) => {
        const label = t(CONFIDENCE_LABELS[citation.confidence ?? 2] || 'Normal')
        const variant =
          citation.confidence === 4
            ? 'default'
            : citation.confidence === 3
              ? 'secondary'
              : citation.confidence === 0
                ? 'destructive'
                : 'outline'
        return (
          <Badge variant={variant as any} className="whitespace-nowrap">
            {label}
          </Badge>
        )
      },
    },
  ]

  const handleRowClick = (citation: Citation) => {
    router.push(`/citations/${citation.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Citations')}</h1>
          <p className="text-muted-foreground">
            {filteredCitations.length === 1
              ? t('1 citation in your collection')
              : t('{n} citations in your collection', { n: filteredCitations.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/citations/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Citation')}
            </Link>
          </Button>
        )}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by ID or page...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterConfidence} onValueChange={setFilterConfidence}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder={t('Filter by confidence')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All Confidence Levels')}</SelectItem>
            <SelectItem value="4">{t('Very High')}</SelectItem>
            <SelectItem value="3">{t('High')}</SelectItem>
            <SelectItem value="2">{t('Normal')}</SelectItem>
            <SelectItem value="1">{t('Low')}</SelectItem>
            <SelectItem value="0">{t('Very Low')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredCitations}
        isLoading={isLoading}
        emptyMessage={t('No citations found. Add your first citation to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
