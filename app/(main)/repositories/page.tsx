'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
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
import { usePermission } from '@/contexts/auth-context'
import { useRepositories } from '@/hooks/use-repositories'
import { getRepositoryIcon, getRepositoryLabel, REPOSITORY_TYPES } from '@/lib/api/repositories'
import type { Repository } from '@/types/models'
import { t } from '@/lib/i18n'

export default function RepositoriesPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const { data: repositories = [], isLoading } = useRepositories()

  // Filter repositories based on search and type
  const filteredRepositories = repositories.filter((repository: Repository) => {
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch =
        repository.gramps_id.toLowerCase().includes(searchLower) ||
        repository.name?.toLowerCase().includes(searchLower) ||
        repository.type?.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    if (filterType !== 'all' && repository.type !== filterType) {
      return false
    }

    return true
  })

  const columns: Column<Repository>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (repository) => (
        <span className="font-mono text-sm text-muted-foreground">{repository.gramps_id}</span>
      ),
    },
    {
      key: 'name',
      title: t('Name'),
      render: (repository) => (
        <div className="flex items-center gap-2">
          <span className="text-xl">{getRepositoryIcon(repository.type)}</span>
          <span className="font-medium">{getRepositoryLabel(repository)}</span>
        </div>
      ),
    },
    {
      key: 'type',
      title: t('Type'),
      render: (repository) => (
        <span className="text-sm text-muted-foreground">{repository.type ? t(repository.type) : '-'}</span>
      ),
    },
  ]

  const handleRowClick = (repository: Repository) => {
    router.push(`/repositories/${repository.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Repositories')}</h1>
          <p className="text-muted-foreground">
            {filteredRepositories.length === 1
              ? t('1 repository in your collection')
              : t('{n} repositories in your collection', { n: filteredRepositories.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/repositories/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Repository')}
            </Link>
          </Button>
        )}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by name, type, or ID...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder={t('Filter by type')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All Types')}</SelectItem>
            {REPOSITORY_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {getRepositoryIcon(type)} {t(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredRepositories}
        isLoading={isLoading}
        emptyMessage={t('No repositories found. Add your first repository to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
