'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { usePermission } from '@/contexts/auth-context'
import { useEvents } from '@/hooks/use-events'
import { formatEventDate, getEventTypeInfo, EVENT_TYPES } from '@/lib/api/events'
import type { Event } from '@/types/models'
import { t } from '@/lib/i18n'

export default function EventsPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const { data: events = [], isLoading } = useEvents()

  // Filter events based on search and type
  const filteredEvents = events.filter((event) => {
    // Search filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch =
        event.gramps_id.toLowerCase().includes(searchLower) ||
        event.type.toLowerCase().includes(searchLower) ||
        event.description?.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    // Type filter
    if (filterType !== 'all' && event.type !== filterType) {
      return false
    }

    return true
  })

  const columns: Column<Event>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (event) => (
        <span className="font-mono text-sm text-muted-foreground">{event.gramps_id}</span>
      ),
    },
    {
      key: 'type',
      title: t('Type'),
      render: (event) => {
        const { label, icon } = getEventTypeInfo(event.type)
        return (
          <Badge variant="outline">
            <span className="mr-1">{icon}</span>
            {label}
          </Badge>
        )
      },
    },
    {
      key: 'date',
      title: t('Date'),
      render: (event) => <span className="text-sm">{formatEventDate(event)}</span>,
    },
    {
      key: 'description',
      title: t('Description'),
      render: (event) => (
        <span className="text-sm text-muted-foreground">{event.description || '-'}</span>
      ),
    },
    {
      key: 'place',
      title: t('Place'),
      render: (event) => (
        <span className="text-sm text-muted-foreground">{event.place ? t('Yes') : '-'}</span>
      ),
    },
  ]

  const handleRowClick = (event: Event) => {
    router.push(`/events/${event.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Events')}</h1>
          <p className="text-muted-foreground">
            {filteredEvents.length === 1
              ? t('1 event in your family tree')
              : t('{n} events in your family tree', { n: filteredEvents.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/events/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Event')}
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by ID, type, or description...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Type Filter */}
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]">
            <Calendar className="mr-2 h-4 w-4" />
            <SelectValue placeholder={t('All types')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All types')}</SelectItem>
            {EVENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredEvents}
        isLoading={isLoading}
        emptyMessage={t('No events found. Add your first event to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
