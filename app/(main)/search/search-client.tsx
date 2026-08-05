'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  Search,
  X,
  User,
  Users,
  MapPin,
  Calendar,
  Book,
  FileText,
  Folder,
  StickyNote,
  Image,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import type { SearchHit, SearchPage } from '@/lib/api/house-search'
import { useOtherFamiliesSearch } from '@/hooks/use-house-search'
import { useCrossHouseNav, useHouses } from '@/hooks/use-houses'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

// Object types as the Gramps search index names them (`type=` filter values).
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
  { value: 'media', label: 'Media', icon: Image },
]

// The search index ranks by relevance by default and additionally supports
// sorting by last-modified (the same two the official Gramps Web client offers).
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'change', label: 'Recently changed' },
]

const PAGE_SIZE = 20

function personName(p?: SearchHit['object']['profile']): string {
  if (!p) return ''
  return [p.name_given, p.name_surname].filter(Boolean).join(' ')
}

/** Human title per object type, mirroring the official client's objectDescription. */
function hitTitle(hit: SearchHit): string {
  const obj = hit.object
  const profile = obj.profile
  switch (hit.object_type) {
    case 'person':
      return personName(profile) || obj.gramps_id || 'Person'
    case 'family': {
      const father = personName(profile?.father)
      const mother = personName(profile?.mother)
      const couple = [father, mother].filter(Boolean).join(' & ')
      return couple || obj.gramps_id || 'Family'
    }
    case 'event': {
      const type =
        profile?.type || (typeof obj.type === 'string' ? obj.type : obj.type?.string)
      return type || obj.gramps_id || 'Event'
    }
    case 'place':
      return (
        profile?.name ||
        (typeof obj.name === 'string' ? obj.name : obj.name?.value) ||
        obj.title ||
        'Place'
      )
    case 'source':
      return obj.title || obj.gramps_id || 'Source'
    case 'citation':
      return obj.page || obj.gramps_id || 'Citation'
    case 'repository':
      return (typeof obj.name === 'string' ? obj.name : obj.name?.value) || 'Repository'
    case 'note': {
      const snippet = obj.text?.string?.trim().split('\n')[0]
      return snippet ? (snippet.length > 80 ? `${snippet.slice(0, 80)}…` : snippet) : 'Note'
    }
    case 'media':
      return obj.desc || obj.title || 'Media'
    default:
      return obj.gramps_id || hit.object_type
  }
}

/** Secondary line: dates/places for people & events, event type, etc. */
function hitDetail(hit: SearchHit): string {
  const profile = hit.object.profile
  switch (hit.object_type) {
    case 'person': {
      const birth = profile?.birth
      const death = profile?.death
      const parts: string[] = []
      if (birth?.date || birth?.place_name) {
        parts.push(`* ${[birth.date, birth.place_name].filter(Boolean).join(', ')}`)
      }
      if (death?.date || death?.place_name) {
        parts.push(`† ${[death.date, death.place_name].filter(Boolean).join(', ')}`)
      }
      return parts.join(' — ')
    }
    case 'event':
      return [profile?.date, profile?.place_name || profile?.place].filter(Boolean).join(', ')
    default:
      return ''
  }
}

// object_type → app route segment.
const ROUTE_BY_TYPE: Record<string, (handle: string) => string> = {
  person: (h) => `/people/${h}`,
  family: (h) => `/families/${h}`,
  event: (h) => `/events/${h}`,
  place: (h) => `/places/${h}`,
  source: (h) => `/sources/${h}`,
  citation: (h) => `/citations/${h}`,
  repository: (h) => `/repositories/${h}`,
  note: (h) => `/notes/${h}`,
  media: (h) => `/media/${h}`,
}

// How to filter by object type depends on the server's search backend:
// newer Gramps Web (sifts index) takes a `type=` param; older ones want the
// filter inside the query string ("nguyen (type:person)") and reject the
// param with a 422. Learned once at runtime, then remembered.
let typeFilterMode: 'param' | 'query' = 'param'

async function fetchSearchPage(
  query: string,
  entityType: string,
  sortBy: string,
  page: number
): Promise<SearchPage> {
  // One request against the server-side full-text index (covers names,
  // gramps IDs, note text, …) — not N requests over the list endpoints.
  const attempt = async (mode: 'param' | 'query') => {
    const params = new URLSearchParams({
      query:
        entityType !== 'all' && mode === 'query' ? `${query} (type:${entityType})` : query,
      locale: 'en',
      profile: 'all',
      page: String(page),
      pagesize: String(PAGE_SIZE),
    })
    if (entityType !== 'all' && mode === 'param') params.set('type', entityType)
    if (sortBy === 'change') params.set('sort', '-change')
    return apiClient.get<SearchHit[]>(`/api/search/?${params.toString()}`)
  }

  let response = await attempt(typeFilterMode)
  if (
    entityType !== 'all' &&
    typeFilterMode === 'param' &&
    'code' in response &&
    response.code === 422
  ) {
    typeFilterMode = 'query'
    response = await attempt(typeFilterMode)
  }

  if (!('data' in response) || !response.data) {
    throw new Error(('error' in response && response.error) || 'Search failed')
  }
  const totalCount =
    'totalCount' in response && typeof response.totalCount === 'number'
      ? response.totalCount
      : response.data.length
  return { hits: response.data, totalCount }
}

export default function SearchClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { houses, activeId } = useHouses()
  const crossNav = useCrossHouseNav()
  const activeLabel = houses.find((h) => h.id === activeId)?.label

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [entityType, setEntityType] = useState(searchParams.get('type') || 'all')
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance')
  const [currentPage, setCurrentPage] = useState(1)
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery)

  // Debounce keystrokes before hitting the API.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Back to page 1 whenever the question changes.
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedQuery, entityType, sortBy])

  const { data, isLoading, isError, isPlaceholderData } = useQuery<SearchPage>({
    queryKey: ['search', debouncedQuery, entityType, sortBy, currentPage],
    queryFn: () => fetchSearchPage(debouncedQuery, entityType, sortBy, currentPage),
    enabled: !!debouncedQuery,
    // Keep the previous page on screen while the next one loads — no flicker
    // while typing or paginating.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  // Reflect the search in the URL (replace, not push — typing must not pile
  // up history entries).
  useEffect(() => {
    const params = new URLSearchParams()
    if (debouncedQuery) params.set('q', debouncedQuery)
    if (entityType !== 'all') params.set('type', entityType)
    if (sortBy !== 'relevance') params.set('sort', sortBy)
    router.replace(params.toString() ? `/search?${params.toString()}` : '/search', {
      scroll: false,
    })
  }, [debouncedQuery, entityType, sortBy, router])

  const getEntityMeta = (type: string) =>
    ENTITY_TYPES.find((e) => e.value === type) ?? { label: type, icon: FileText }

  const handleItemClick = (hit: SearchHit) => {
    const handle = hit.object.handle || hit.handle
    const toRoute = ROUTE_BY_TYPE[hit.object_type]
    if (toRoute && handle) router.push(toRoute(handle))
  }

  // Lookups merge: the other families' top hits ride along with every query.
  const otherFamilies = useOtherFamiliesSearch(debouncedQuery)

  const hits = data?.hits ?? []
  const totalCount = data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          {otherFamilies.multiHouse && activeLabel
            ? `Searching ${activeLabel} — matches from your other families appear below`
            : 'Search across all entities in your family tree'}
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
                  placeholder="Search for people, places, events…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  autoFocus
                />
              </div>
              {searchQuery && (
                <Button variant="ghost" size="icon" onClick={() => setSearchQuery('')}>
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
                  {ENTITY_TYPES.map((type) => (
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
                  {SORT_OPTIONS.map((option) => (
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
      {isLoading && !!debouncedQuery ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              An error occurred while searching. Please try again.
            </p>
          </CardContent>
        </Card>
      ) : !debouncedQuery ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">
              Enter a search term to find entities in your family tree
            </p>
          </CardContent>
        </Card>
      ) : hits.length > 0 ? (
        <div className="space-y-3" style={{ opacity: isPlaceholderData ? 0.6 : 1 }}>
          <p className="text-sm text-muted-foreground">
            {totalCount} {totalCount === 1 ? 'result' : 'results'}
          </p>
          {hits.map((hit) => {
            const meta = getEntityMeta(hit.object_type)
            const Icon = meta.icon
            const detail = hitDetail(hit)
            return (
              <Card
                key={`${hit.object_type}-${hit.handle}`}
                className="cursor-pointer transition-colors hover:bg-accent"
                onClick={() => handleItemClick(hit)}
              >
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="rounded-full bg-primary/10 p-2">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{hitTitle(hit)}</h3>
                      <Badge variant="secondary">{meta.label}</Badge>
                      {hit.object.gramps_id && (
                        <span className="text-sm text-muted-foreground">
                          ({hit.object.gramps_id})
                        </span>
                      )}
                    </div>
                    {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
                  </div>
                </CardContent>
              </Card>
            )
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              No results found for &ldquo;{debouncedQuery}&rdquo;
              {otherFamilies.multiHouse ? ' in this family' : ''}
            </p>
          </CardContent>
        </Card>
      )}

      {/* From your other families — lookups merge; opening a hit switches in. */}
      {otherFamilies.multiHouse && debouncedQuery
        ? otherFamilies.groups.map((group) => {
            if (group.isError) {
              return (
                <p key={group.house.id} className="text-sm text-destructive">
                  {group.house.label} could not be searched — sign in again to include it.
                </p>
              )
            }
            if (group.hits.length === 0) return null
            return (
              <div key={group.house.id} className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 border-t pt-4">
                  <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    From {group.house.label}
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {group.totalCount} {group.totalCount === 1 ? 'match' : 'matches'} — opening
                    one switches you into this family
                  </span>
                </div>
                {group.hits.map((hit) => {
                  const meta = getEntityMeta(hit.object_type)
                  const Icon = meta.icon
                  const detail = hitDetail(hit)
                  const handle = hit.object.handle || hit.handle
                  const toRoute = ROUTE_BY_TYPE[hit.object_type]
                  return (
                    <Card
                      key={`${group.house.id}-${hit.object_type}-${hit.handle}`}
                      className="cursor-pointer transition-colors hover:bg-accent"
                      onClick={() => {
                        if (toRoute && handle) crossNav(group.house.id, toRoute(handle))
                      }}
                    >
                      <CardContent className="flex items-center gap-4 p-4">
                        <div className="rounded-full bg-primary/10 p-2">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{hitTitle(hit)}</h3>
                            <Badge variant="secondary">{meta.label}</Badge>
                            <Badge variant="outline">{group.house.label}</Badge>
                          </div>
                          {detail && (
                            <p className="text-sm text-muted-foreground">{detail}</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )
          })
        : null}
    </div>
  )
}
