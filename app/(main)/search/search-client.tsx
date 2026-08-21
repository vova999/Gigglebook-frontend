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
import { searchPage, type SearchHit, type SearchPage } from '@/lib/api/search'
import { useHouses } from '@/hooks/use-houses'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getLocale, LOCALE_TAGS, t } from '@/lib/i18n'

// Object types as the Gramps search index names them (`type=` filter values).
// Labels are English keys: this array is built at import time, so the
// translation happens wherever a label is rendered.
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

/**
 * The line above the results — what was asked, and how much of the answer we
 * can honestly claim.
 *
 * Two things it must not overstate. A blank box with a type filter set is
 * showing all PEOPLE, not everything; reading "Showing everything — 143
 * entries" as the size of the tree is a real misunderstanding to hand
 * someone. And when the server sends no total (`null`), say nothing about
 * one rather than passing the current page off as the whole set.
 */
function resultsSummary(opts: {
  query: string
  /** The active filter's plural label ("people"), or null while it is "All". */
  typeLabel: string | null
  totalCount: number | null
  shown: number
  scope: string
}): string {
  const { query, typeLabel, totalCount, shown, scope } = opts
  const tag = LOCALE_TAGS[getLocale()]

  if (query) {
    if (totalCount === null) {
      return shown === 1
        ? t('Showing 1 result')
        : t('Showing {n} results', { n: shown.toLocaleString(tag) })
    }
    return totalCount === 1
      ? t('1 result')
      : t('{n} results', { n: totalCount.toLocaleString(tag) })
  }

  const what = typeLabel ? t('Showing all {type}', { type: typeLabel }) : t('Showing everything')
  if (totalCount === null) return `${what}${scope}`
  const entries =
    totalCount === 1
      ? t('1 entry')
      : t('{n} entries', { n: totalCount.toLocaleString(tag) })
  return `${what} — ${entries}${scope}`
}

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
      return personName(profile) || obj.gramps_id || t('Person')
    case 'family': {
      const father = personName(profile?.father)
      const mother = personName(profile?.mother)
      const couple = [father, mother].filter(Boolean).join(' & ')
      return couple || obj.gramps_id || t('Family')
    }
    case 'event': {
      const type =
        profile?.type || (typeof obj.type === 'string' ? obj.type : obj.type?.string)
      return type || obj.gramps_id || t('Event')
    }
    case 'place':
      return (
        profile?.name ||
        (typeof obj.name === 'string' ? obj.name : obj.name?.value) ||
        obj.title ||
        t('Place')
      )
    case 'source':
      return obj.title || obj.gramps_id || t('Source')
    case 'citation':
      return obj.page || obj.gramps_id || t('Citation')
    case 'repository':
      return (typeof obj.name === 'string' ? obj.name : obj.name?.value) || t('Repository')
    case 'note': {
      const snippet = obj.text?.string?.trim().split('\n')[0]
      return snippet ? (snippet.length > 80 ? `${snippet.slice(0, 80)}…` : snippet) : t('Note')
    }
    case 'media':
      return obj.desc || obj.title || t('Media')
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

export default function SearchClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { houses, activeId } = useHouses()
  const activeLabel = houses.find((h) => h.id === activeId)?.label
  // Search is scoped to the active family (docs/MULTI_TREE_DESIGN.md §4): the
  // trees are separate databases and a switch is a hard context switch. With
  // more than one family signed in we say WHICH one we searched, so an empty
  // result is read as "not in this family" rather than "not anywhere".
  const multiHouse = houses.length > 1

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
    // One request against the server-side full-text index (covers names,
    // gramps IDs, note text, …) — not N requests over the list endpoints.
    queryFn: () =>
      searchPage({
        query: debouncedQuery,
        entityType,
        sortBy,
        page: currentPage,
        pageSize: PAGE_SIZE,
      }),
    // Keep the previous page on screen while the next one loads — no flicker
    // while typing or paginating.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  // Step back off a page that turned out not to exist. Without a total we
  // guess there is a next page whenever a full one came back, so the guess
  // can overshoot by one — and the empty-results card replaces the whole
  // results block, pagination included, leaving no way back and the false
  // claim that nothing matched. Reachable only when the total is unknown;
  // `isPlaceholderData` keeps this off the previous page's rows.
  useEffect(() => {
    if (!data || isPlaceholderData) return
    if (currentPage > 1 && data.hits.length === 0) setCurrentPage((page) => page - 1)
  }, [data, isPlaceholderData, currentPage])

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

  const hits = data?.hits ?? []
  const totalCount = data?.totalCount ?? null
  // With no total to divide, a full page is the only evidence there is more
  // after it — enough for a working Next button, where assuming one page
  // would strand the rest of the tree behind hidden pagination.
  const totalPages = totalCount === null ? null : Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const hasNextPage = totalPages === null ? hits.length === PAGE_SIZE : currentPage < totalPages
  // A trailing " in Nhà Nội" — its own phrase, so Vietnamese can put the
  // preposition where it belongs.
  const scope = multiHouse && activeLabel ? t(' in {family}', { family: activeLabel }) : ''

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('Search')}</h1>
        {/* Which family this searches is answered by the scope bar above
            (and the app-bar chip), so it isn't repeated here. */}
        <p className="text-muted-foreground">{t('Search across all entities in your family tree')}</p>
      </div>

      {/* Search Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t('Search for people, places, events…')}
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
                  <SelectValue placeholder={t('Entity type')} />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <type.icon className="h-4 w-4" />
                        {t(type.label)}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t('Sort by')} />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.label)}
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
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              {t('An error occurred while searching. Please try again.')}
            </p>
          </CardContent>
        </Card>
      ) : hits.length > 0 ? (
        <div className="space-y-3" style={{ opacity: isPlaceholderData ? 0.6 : 1 }}>
          <p className="text-sm text-muted-foreground">
            {resultsSummary({
              query: debouncedQuery,
              typeLabel:
                entityType === 'all' ? null : t(getEntityMeta(entityType).label).toLowerCase(),
              totalCount,
              shown: hits.length,
              scope,
            })}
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
                      <Badge variant="secondary">{t(meta.label)}</Badge>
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
          {(currentPage > 1 || hasNextPage) && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                {t('Previous')}
              </Button>
              <span className="text-sm text-muted-foreground">
                {totalPages === null
                  ? t('Page {current}', { current: currentPage })
                  : t('Page {current} of {total}', { current: currentPage, total: totalPages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasNextPage}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                {t('Next')}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">
              {debouncedQuery
                ? `${t('No results found for “{query}”', { query: debouncedQuery })}${scope}`
                : entityType !== 'all'
                  ? // Blank box, so this is the type filter coming up empty —
                    // not an empty tree.
                    `${t('No {type} recorded yet', {
                      type: t(getEntityMeta(entityType).label).toLowerCase(),
                    })}${scope}`
                  : `${t('Nothing recorded yet')}${scope}`}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
