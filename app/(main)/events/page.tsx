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
      title: 'ID',
      render: (event) => (
        <span className="font-mono text-sm text-muted-foreground">{event.gramps_id}</span>
      ),
    },
    {
      key: 'type',
      title: 'Type',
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
      title: 'Date',
      render: (event) => <span className="text-sm">{formatEventDate(event)}</span>,
    },
    {
      key: 'description',
      title: 'Description',
      render: (event) => (
        <span className="text-sm text-muted-foreground">{event.description || '-'}</span>
      ),
    },
    {
      key: 'place',
      title: 'Place',
      render: (event) => (
        <span className="text-sm text-muted-foreground">{event.place ? 'Yes' : '-'}</span>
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
          <h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="text-muted-foreground">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'} in your
            family tree
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/events/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Event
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
            placeholder="Search by ID, type, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Type Filter */}
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]">
            <Calendar className="mr-2 h-4 w-4" />
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {EVENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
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
        emptyMessage="No events found. Add your first event to get started!"
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
