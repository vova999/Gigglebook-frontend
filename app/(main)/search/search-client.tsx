'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Search, Filter, X, User, Users, MapPin, Calendar, Book, FileText, Folder, StickyNote, Image, Loader2 } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { buildQueryString } from '@/hooks/use-api'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import type { QueryOptions } from '@/types/api'
import type { SearchResult } from '@/types/models'

// Entity types mapping
const ENTITY_TYPES = [
  { value: 'all', label: 'All', icon: Search },
  { value: 'person', label: 'People', icon: User },
  { value: 'family', label: 'Families', icon: Users },
  { value: 'event', label: 'Events', icon: Calendar },
  { value: 'place', label: 'Places', icon: MapPin },
  { value: 'source', label: 'Sources', icon: Book },
  { value: 'citation', label: 'Citations', icon: FileText },
  { value: 'repository', label: 'Repositories', icon: Folder },
  { value: 'note', label: 'Notes', icon: StickyNote },
  { value: 'media', label: 'Media', icon: Image }
]

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'change', label: 'Recently Changed' },
  { value: 'name', label: 'Name' },
  { value: 'date', label: 'Date' }
]

interface SearchResultItem {
  handle: string
  _class: string
  gramps_id?: string
  name?: string
  title?: string
  label?: string
  description?: string
  change?: number
  date?: any
  type?: string
  profile?: any
}

export default function SearchClient() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [entityType, setEntityType] = useState(searchParams.get('type') || 'all')
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance')
  const [currentPage, setCurrentPage] = useState(1)
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery)

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch search results
  const { data: results, isLoading, error, refetch } = useQuery<SearchResultItem[]>({
    queryKey: ['search', debouncedQuery, entityType, sortBy, currentPage],
    queryFn: async () => {
      if (!debouncedQuery) return []

      const endpoints = entityType === 'all'
        ? ['people', 'families', 'events', 'places', 'sources', 'citations', 'repositories', 'notes', 'media']
        : [entityType === 'person' ? 'people' : `${entityType}s`]

      const allResults: SearchResultItem[] = []

      for (const endpoint of endpoints) {
        const params: QueryOptions = {
          search: debouncedQuery,
          pagesize: 20,
          page: currentPage,
          profile: 'all'
        }

        if (sortBy !== 'relevance') {
          params.sort = sortBy === 'change' ? '-change' : sortBy
        }

        const queryString = buildQueryString(params)
        const response = await apiClient.get<any[]>(`/api/${endpoint}/?${queryString}`)

        if ('data' in response && response.data) {
          allResults.push(...response.data.map((item: any) => ({
            ...item,
            _class: endpoint.slice(0, -1) // Remove 's' from endpoint name
          })))
        }
      }

      return allResults
    },
    enabled: !!debouncedQuery
  })

  // Update URL params
  useEffect(() => {
    const params = new URLSearchParams()
    if (searchQuery) params.set('q', searchQuery)
    if (entityType !== 'all') params.set('type', entityType)
    if (sortBy !== 'relevance') params.set('sort', sortBy)

    const newUrl = params.toString() ? `/search?${params.toString()}` : '/search'
    router.push(newUrl, { scroll: false })
  }, [searchQuery, entityType, sortBy, router])

  const getEntityIcon = (type: string) => {
    const entity = ENTITY_TYPES.find(e => e.value === type.toLowerCase())
    return entity?.icon || FileText
  }

  const getEntityLabel = (type: string) => {
    const entity = ENTITY_TYPES.find(e => e.value === type.toLowerCase())
    return entity?.label || type
  }

  const getItemTitle = (item: SearchResultItem) => {
    return item.name || item.title || item.label || item.gramps_id || 'Unnamed'
  }

  const getItemDescription = (item: SearchResultItem) => {
    if (item.description) return item.description
    if (item.profile?.name_given && item.profile?.name_surname) {
      return `${item.profile.name_given} ${item.profile.name_surname}`
    }
    if (item.type) return item.type
    return ''
  }

  const handleItemClick = (item: SearchResultItem) => {
    const routeMap: Record<string, string> = {
      'person': 'people',
      'people': 'people',
      'family': 'families',
      'familie': 'families',
      'event': 'events',
      'place': 'places',
      'source': 'sources',
      'citation': 'citations',
      'repository': 'repositories',
      'repositorie': 'repositories',
      'note': 'notes',
      'media': 'media'
    }

    const route = routeMap[item._class.toLowerCase()]
    if (route && item.handle) {
      router.push(`/${route}/${item.handle}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          Search across all entities in your family tree
        </p>
      </div>

      {/* Search Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search for people, places, events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchQuery('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              <Select value={entityType} onValueChange={setEntityType}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Entity type" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <type.icon className="h-4 w-4" />
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              An error occurred while searching. Please try again.
            </p>
          </CardContent>
        </Card>
      ) : !searchQuery ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">
              Enter a search term to find entities in your family tree
            </p>
          </CardContent>
        </Card>
      ) : results && results.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Found {results.length} results
          </p>
          {results.map((item, index) => {
            const Icon = getEntityIcon(item._class)
            return (
              <Card
                key={`${item._class}-${item.handle}-${index}`}
                className="cursor-pointer transition-colors hover:bg-accent"
                onClick={() => handleItemClick(item)}
              >
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="rounded-full bg-primary/10 p-2">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{getItemTitle(item)}</h3>
                      <Badge variant="secondary">
                        {getEntityLabel(item._class)}
                      </Badge>
                      {item.gramps_id && (
                        <span className="text-sm text-muted-foreground">
                          ({item.gramps_id})
                        </span>
                      )}
                    </div>
                    {getItemDescription(item) && (
                      <p className="text-sm text-muted-foreground">
                        {getItemDescription(item)}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              No results found for "{searchQuery}"
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}