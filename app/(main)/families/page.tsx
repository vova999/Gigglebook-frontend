'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { usePermission } from '@/contexts/auth-context'
import type { Family } from '@/types/models'
import { useFamilies } from '@/hooks/use-families'
import { usePerson } from '@/hooks/use-people'
import { t } from '@/lib/i18n'

// Component to fetch and display person name
function PersonName({ handle }: { handle?: string }) {
  const { data: person } = usePerson(handle || '', { enabled: !!handle })
  if (!handle) return <span>{t('Unknown')}</span>
  if (!person) return <span>...</span>
  return <span>{person.name_given} {person.name_surname}</span>
}

export default function FamiliesPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')

  // Fetch families from API
  const { data: families = [], isLoading, error } = useFamilies()

  // Filter families by search query
  const filteredFamilies = families.filter((family) => {
    if (!searchQuery) return true
    const search = searchQuery.toLowerCase()
    return family.gramps_id.toLowerCase().includes(search)
  })

  // Show loading or error states
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">{t('Loading families...')}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Failed to load families')}</h2>
          <p className="text-muted-foreground">{t('There was an error loading the families data.')}</p>
        </div>
      </div>
    )
  }

  const columns: Column<Family>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (family) => (
        <span className="font-mono text-sm text-muted-foreground">{family.gramps_id}</span>
      ),
    },
    {
      key: 'father',
      title: t('Father'),
      render: (family) => (
        <div className="font-medium">
          <PersonName handle={family.father_handle} />
        </div>
      ),
    },
    {
      key: 'mother',
      title: t('Mother'),
      render: (family) => (
        <div className="font-medium">
          <PersonName handle={family.mother_handle} />
        </div>
      ),
    },
    {
      key: 'relationship',
      title: t('Relationship'),
      render: (family) => (
        <Badge variant={family.relationship === 'Married' ? 'default' : 'secondary'}>
          {family.relationship || t('Unknown')}
        </Badge>
      ),
    },
    {
      key: 'children',
      title: t('Children'),
      render: (family) => (
        <span className="text-sm text-muted-foreground">{family.child_ref_list?.length || 0}</span>
      ),
    },
  ]

  const handleRowClick = (family: Family) => {
    router.push(`/families/${family.handle}`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Families')}</h1>
          <p className="text-muted-foreground">
            {filteredFamilies.length === 1
              ? t('1 family in your family tree')
              : t('{n} families in your family tree', { n: filteredFamilies.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/families/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Family')}
            </Link>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by ID or parent names...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredFamilies}
        emptyMessage={t('No families found. Add your first family to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
