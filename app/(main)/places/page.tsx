'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search, MapPin } from 'lucide-react'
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
import { usePlaces } from '@/hooks/use-places'
import {
  formatCoordinates,
  hasCoordinates,
  getPlaceTypeInfo,
  placeLabel,
  placeType,
  PLACE_TYPES,
} from '@/lib/api/places'
import type { Place } from '@/types/models'
import { t } from '@/lib/i18n'

export default function PlacesPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const { data: places = [], isLoading } = usePlaces()

  // Filter places based on search and type
  const filteredPlaces = places.filter((place) => {
    // Search filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch =
        place.gramps_id.toLowerCase().includes(searchLower) ||
        placeLabel(place).toLowerCase().includes(searchLower) ||
        placeType(place).toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    // Type filter
    if (filterType !== 'all' && placeType(place) !== filterType) {
      return false
    }

    return true
  })

  const columns: Column<Place>[] = [
    {
      key: 'gramps_id',
      title: t('ID'),
      render: (place) => (
        <span className="font-mono text-sm text-muted-foreground">{place.gramps_id}</span>
      ),
    },
    {
      key: 'name',
      title: t('Name'),
      render: (place) => <span className="font-medium">{placeLabel(place) || t('Unnamed Place')}</span>,
    },
    {
      key: 'type',
      title: t('Type'),
      render: (place) => {
        const type = placeType(place)
        if (!type) return <span className="text-muted-foreground">-</span>
        const { label, icon } = getPlaceTypeInfo(type)
        return (
          <Badge variant="outline">
            <span className="mr-1">{icon}</span>
            {label}
          </Badge>
        )
      },
    },
    {
      key: 'coordinates',
      title: t('Coordinates'),
      render: (place) => (
        <span className="text-sm text-muted-foreground">
          {hasCoordinates(place) ? formatCoordinates(place) : t('No coordinates')}
        </span>
      ),
    },
    {
      key: 'code',
      title: t('Code'),
      render: (place) => (
        <span className="text-sm text-muted-foreground">{place.code || '-'}</span>
      ),
    },
  ]

  const handleRowClick = (place: Place) => {
    router.push(`/places/${place.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Places')}</h1>
          <p className="text-muted-foreground">
            {filteredPlaces.length === 1
              ? t('1 place in your family tree')
              : t('{n} places in your family tree', { n: filteredPlaces.length })}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/places/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Place')}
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
            placeholder={t('Search by name, ID, or type...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Type Filter */}
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]">
            <MapPin className="mr-2 h-4 w-4" />
            <SelectValue placeholder={t('All types')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('All types')}</SelectItem>
            {PLACE_TYPES.map((type) => (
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
        data={filteredPlaces}
        isLoading={isLoading}
        emptyMessage={t('No places found. Add your first place to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
