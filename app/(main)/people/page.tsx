'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { vi as viDateFns } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { PeopleFilters, type FilterValue } from '@/components/filters/people-filters'
import { PersonPortrait } from '@/components/people/person-portrait'
import { usePermission } from '@/contexts/auth-context'
import type { Person } from '@/types/models'
import { usePeople } from '@/hooks/use-people'
import { extractYMD } from '@/lib/home/gramps-dates'
import { getLocale, t } from '@/lib/i18n'

export default function PeoplePage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortColumn, setSortColumn] = useState<string>('surname')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [filters, setFilters] = useState<FilterValue>({})

  // One fetch of everyone, sorted in the browser.
  //
  // No page size: the filters and the DataTable's own paging both work over
  // the full list here, so a server-side page would hide people from the
  // search rather than just from the current page. Sorting follows the same
  // reasoning — asking the server would put the sort in the query key, so
  // each of the eight column/direction combinations became its own full-tree
  // download and its own full-tree cache entry, none of them shared with the
  // pickers' `['people', undefined]`. The rows are already in memory; a
  // header click should not go to the network.
  const { data: people = [], isLoading, error, totalCount } = usePeople()

  // Helper function to get person's name parts
  const getPersonName = (person: any) => {
    const given = person.name_given ||
                  person.primary_name?.first_name ||
                  person.profile?.name_given || ''
    const surname = person.name_surname ||
                   person.primary_name?.surname_list?.[0]?.surname ||
                   person.profile?.name_surname || ''
    return { given, surname }
  }

  // Helper function to get birth/death dates
  const getPersonDate = (person: any, type: 'birth' | 'death') => {
    // Check profile data first
    if (person.profile?.[type]?.date) {
      return person.profile[type].date
    }
    // Check direct date field
    if (person[type]?.date?.dateval) {
      const dateval = person[type].date.dateval
      if (dateval.length >= 3) {
        return `${dateval[0]}-${String(dateval[1]).padStart(2, '0')}-${String(dateval[2]).padStart(2, '0')}`
      }
    }
    return null
  }

  // Sortable value for a date column, or null when there is no date at all.
  // Profile dates arrive as formatted strings ("about 1950-03") and raw ones
  // as (d, m, y) arrays; `extractYMD` reads both, so this sorts by the date
  // rather than by how it was spelled.
  const dateSortKey = (person: any, type: 'birth' | 'death'): number | null => {
    const ymd = extractYMD(person.profile?.[type]?.date ?? person[type]?.date)
    return ymd ? ymd.y * 10000 + ymd.m * 100 + ymd.d : null
  }

  // People with no date sort last whichever way the column points. Handling
  // them BEFORE the direction multiplier is the whole point: a large sentinel
  // key sinks them ascending but floats them all to the top descending, so
  // clicking "Birth Date" twice would fill page one with rows reading "-" and
  // push the actual dates out of sight. Same for "Death Date", where the
  // undated rows are every living person.
  const byDate = (a: any, b: any, type: 'birth' | 'death', direction: number) => {
    const left = dateSortKey(a, type)
    const right = dateSortKey(b, type)
    if (left === null || right === null) {
      if (left === right) return 0
      return left === null ? 1 : -1
    }
    return (left - right) * direction
  }

  // Filter and sort people based on search, filters and the chosen column
  const filteredPeople = useMemo(() => {
    let filtered = [...people]

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((person) => {
        const { given, surname } = getPersonName(person)
        const fullName = `${given} ${surname}`.toLowerCase()
        const grampsId = person.gramps_id?.toLowerCase() || ''
        return fullName.includes(query) || grampsId.includes(query)
      })
    }

    // Apply birth year filters
    if (filters.birthYearMin || filters.birthYearMax) {
      filtered = filtered.filter((person) => {
        const birthDate = getPersonDate(person, 'birth')
        if (!birthDate) return false
        const year = parseInt(birthDate.split('-')[0])
        if (filters.birthYearMin && year < filters.birthYearMin) return false
        if (filters.birthYearMax && year > filters.birthYearMax) return false
        return true
      })
    }

    // Apply death year filters
    if (filters.deathYearMin || filters.deathYearMax) {
      filtered = filtered.filter((person) => {
        const deathDate = getPersonDate(person, 'death')
        if (!deathDate) return false
        const year = parseInt(deathDate.split('-')[0])
        if (filters.deathYearMin && year < filters.deathYearMin) return false
        if (filters.deathYearMax && year > filters.deathYearMax) return false
        return true
      })
    }

    // Apply gender filter
    if (filters.gender) {
      filtered = filtered.filter((person) => {
        return person.gender?.toString() === filters.gender
      })
    }

    // Apply association filters
    if (filters.hasEvents) {
      filtered = filtered.filter((person) =>
        person.event_ref_list && person.event_ref_list.length > 0
      )
    }
    if (filters.hasMedia) {
      filtered = filtered.filter((person) =>
        person.media_list && person.media_list.length > 0
      )
    }
    if (filters.hasNotes) {
      filtered = filtered.filter((person) =>
        person.note_list && person.note_list.length > 0
      )
    }
    if (filters.hasCitations) {
      filtered = filtered.filter((person) =>
        person.citation_list && person.citation_list.length > 0
      )
    }

    const direction = sortDirection === 'asc' ? 1 : -1
    return filtered.sort((a, b) => {
      switch (sortColumn) {
        case 'birth':
        case 'death':
          return byDate(a, b, sortColumn, direction)
        case 'change': {
          // Never-changed rows sort last in both directions too, for the same
          // reason — otherwise they and the undated rows pile up at opposite
          // ends of the table depending on which column you clicked.
          const left = a.change ?? null
          const right = b.change ?? null
          if (left === null || right === null) {
            if (left === right) return 0
            return left === null ? 1 : -1
          }
          return (left - right) * direction
        }
        default: {
          const left = getPersonName(a)
          const right = getPersonName(b)
          return (
            (left.surname.localeCompare(right.surname) ||
              left.given.localeCompare(right.given)) * direction
          )
        }
      }
    })
  }, [people, searchQuery, filters, sortColumn, sortDirection])

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  const columns: Column<Person>[] = [
    {
      key: 'portrait',
      title: '',
      render: (person) => <PersonPortrait person={person} size={32} />,
    },
    {
      key: 'gramps_id',
      title: t('Gramps ID'),
      render: (person) => (
        <span className="font-mono text-sm">{person.gramps_id}</span>
      ),
    },
    {
      key: 'surname',
      title: (
        <button
          className="flex items-center gap-1 hover:text-primary"
          onClick={() => handleSort('surname')}
        >
          {t('Surname')}
          {sortColumn === 'surname' ? (
            sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          ) : (
            <ArrowUpDown className="h-3 w-3 opacity-50" />
          )}
        </button>
      ),
      render: (person) => {
        const { surname } = getPersonName(person)
        return <span>{surname || '-'}</span>
      },
    },
    {
      key: 'given',
      title: t('Given name'),
      render: (person) => {
        const { given } = getPersonName(person)
        return <span>{given || '-'}</span>
      },
    },
    {
      key: 'birth',
      title: (
        <button
          className="flex items-center gap-1 hover:text-primary"
          onClick={() => handleSort('birth')}
        >
          {t('Birth Date')}
          {sortColumn === 'birth' ? (
            sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          ) : (
            <ArrowUpDown className="h-3 w-3 opacity-50" />
          )}
        </button>
      ),
      render: (person) => {
        const birthDate = getPersonDate(person, 'birth')
        return (
          <span className="text-sm text-muted-foreground">
            {birthDate || '-'}
          </span>
        )
      },
    },
    {
      key: 'death',
      title: (
        <button
          className="flex items-center gap-1 hover:text-primary"
          onClick={() => handleSort('death')}
        >
          {t('Death Date')}
          {sortColumn === 'death' ? (
            sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          ) : (
            <ArrowUpDown className="h-3 w-3 opacity-50" />
          )}
        </button>
      ),
      render: (person) => {
        const deathDate = getPersonDate(person, 'death')
        return (
          <span className="text-sm text-muted-foreground">
            {deathDate || '-'}
          </span>
        )
      },
    },
    {
      key: 'change',
      title: (
        <button
          className="flex items-center gap-1 hover:text-primary"
          onClick={() => handleSort('change')}
        >
          {t('Last changed')}
          {sortColumn === 'change' ? (
            sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
          ) : (
            <ArrowUpDown className="h-3 w-3 opacity-50" />
          )}
        </button>
      ),
      render: (person) => {
        if (!person.change) return <span className="text-sm text-muted-foreground">-</span>
        const changeDate = new Date(person.change * 1000)
        return (
          <span className="text-sm text-muted-foreground">
            {formatDistanceToNow(changeDate, {
              addSuffix: true,
              // date-fns ships the Vietnamese forms; without this the column
              // says "3 days ago" in an otherwise Vietnamese table.
              locale: getLocale() === 'vi' ? viDateFns : undefined,
            })}
          </span>
        )
      },
    },
  ]

  const handleRowClick = (person: Person) => {
    router.push(`/people/${person.handle}`)
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="rounded-md border border-destructive bg-destructive/10 p-4">
          <p className="text-sm text-destructive">
            {t('Failed to load people. Please check your connection and try again.')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('People')}</h1>
          <p className="text-muted-foreground">
            {isLoading
              ? t('Loading...')
              : totalCount
                ? totalCount === 1
                  ? t('1 person in your family tree')
                  : t('{n} people in your family tree', { n: totalCount })
                : t('No people in your family tree')}
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/people/new">
              <Plus className="mr-2 h-4 w-4" />
              {t('Add Person')}
            </Link>
          </Button>
        )}
      </div>

      {/* Filters and Search */}
      <PeopleFilters
        filters={filters}
        onFiltersChange={setFilters}
        totalCount={filteredPeople.length}
      />
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('Search by name or ID...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredPeople}
        isLoading={isLoading}
        emptyMessage={t('No people found. Add your first person to get started!')}
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
