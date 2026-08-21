'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { usePermission } from '@/contexts/auth-context'
import { useSources } from '@/hooks/use-sources'
import { getSourceLabel } from '@/lib/api/sources'
import type { Source } from '@/types/models'
import { t } from '@/lib/i18n'

export default function SourcesPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: sources = [], isLoading } = useSources()

  // Filter sources based on search
  const filteredSources = sources.filter((source) => {
    if (!searchQuery) return true
    const searchLower = searchQuery.toLowerCase()
    return (
      source.gramps_id.toLowerCase().includes(searchLower) ||
      source.title?.toLowerCase().includes(searchLower) ||
      source.author?.toLowerCase().includes(searchLower) ||
      source.abbrev?.toLowerCase().includes(searchLower)
    )
  })

  const columns: Column<Source>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (source) => (
        <span className="font-mono text-sm text-muted-foreground">{source.gramps_id}</span>
      ),
    },
    {
      key: 'title',
      title: t('Title'),
      render: (source) => <span className="font-medium">{getSourceLabel(source)}</span>,
    },
    {
      key: 'author',
      title: t('Author'),
      render: (source) => (
        <span className="text-sm text-muted-foreground">{source.author || '-'}</span>
      ),
    },
    {
      key: 'pubinfo',
      title: t('Publication Info'),
      render: (source) => (
        <span className="text-sm text-muted-foreground">{source.pubinfo || '-'}</span>
      ),
    },
  ]

  const handleRowClick = (source: Source) => {
    router.push(`/sources/${source.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Sources')}</h1>
          <p className="text-muted-foreground">
            {filteredSources.length === 1
              ? t('1 source in your research')
              : t('{n} sources in your research', { n: filteredSources.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/sources/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Source')}
            </Link>
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by title, author, or ID...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredSources}
        isLoading={isLoading}
        emptyMessage={t('No sources found. Add your first source to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
