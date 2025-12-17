'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, format, isToday } from 'date-fns'
import {
  User, Users, Calendar, MapPin, FileText, Image, StickyNote,
  Quote, Building, Clock, Cake, Heart,
  UserPlus, Edit, Home, BookOpen, BarChart3, History, Download
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PersonSelector } from '@/components/forms/person-selector'
import { useAuth } from '@/contexts/auth-context'
import { apiClient } from '@/lib/api/client'
import { getHomePerson, setHomePerson as saveHomePerson } from '@/lib/auth/tokens'
import type { Person, Event, BlogPost } from '@/types/models'
import type { DatabaseInfo } from '@/types/api'

interface RecentChange {
  handle: string
  gramps_id: string
  object_type: string
  change: number
  label?: string
  name?: string
}

interface Anniversary {
  type: 'birth' | 'death' | 'marriage'
  date: string
  years?: number
  person?: Person
  family?: any
  label: string
}

export default function HomePage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { permissions, isAuthenticated, isLoading: authLoading } = useAuth()
  const [homePerson, setHomePerson] = useState<string | null>(null)
  const [showPersonSelector, setShowPersonSelector] = useState(false)

  // Load home person from tree settings (matches gramps-web)
  useEffect(() => {
    const stored = getHomePerson()
    if (stored) {
      setHomePerson(stored)
    }
  }, [])

  // Fetch database statistics - only run when authenticated
  const { data: dbInfo, error: dbInfoError, isLoading: loadingDbInfo } = useQuery<DatabaseInfo | null>({
    queryKey: ['database', 'info'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<DatabaseInfo>('/api/metadata/')
        if ('data' in response && response.data) {
          return response.data
        }
        if ('error' in response) {
          console.error('Failed to fetch database info:', response.error, response.message, response.code)
          // Return null but don't throw - allow page to render without stats
          return null
        }
        return null
      } catch (error) {
        console.error('Failed to fetch database info:', error)
        return null
      }
    },
    enabled: !authLoading && isAuthenticated, // Only run when auth check is complete and user is authenticated
    retry: 1,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Fetch home person details
  const { data: homePersonData } = useQuery<Person>({
    queryKey: ['person', homePerson],
    queryFn: async () => {
      if (!homePerson) return null
      console.log('Fetching home person with gramps_id:', homePerson)
      // Use gramps_id query parameter with profile and extend parameters (matches original gramps-web)
      const response = await apiClient.get<Person[]>(`/api/people/?gramps_id=${homePerson}&profile=self&extend=media_list`)
      if ('data' in response && response.data && Array.isArray(response.data) && response.data.length > 0) {
        console.log('Home person data loaded:', response.data[0].gramps_id)
        return response.data[0] // API returns array, take first item
      }
      if ('error' in response) {
        console.log('Could not load home person:', response.error)
      }
      return null
    },
    enabled: !authLoading && isAuthenticated && !!homePerson,
    retry: false, // Don't retry if home person doesn't exist
  })

  // Fetch recent changes - use search API
  const { data: recentChanges, isLoading: loadingChanges } = useQuery<RecentChange[]>({
    queryKey: ['recent-changes'],
    queryFn: async () => {
      const query = encodeURIComponent('*')
      // Add timestamp filter for changes in the last year (matches original gramps-web)
      const now = Math.floor(Date.now() / 1000)
      const roundedNow = now - (now % 100000) // Cache-friendly rounding
      const ts = roundedNow - 365 * 24 * 60 * 60 // 1 year ago
      const response = await apiClient.get<any[]>(
        `/api/search/?sort=-change&query=${query}&change=${encodeURIComponent(`>${ts}`)}&profile=all&page=1&pagesize=8&locale=en`
      )
      if ('data' in response && response.data) {
        return response.data.map(item => ({
          handle: item.handle,
          gramps_id: item.gramps_id,
          object_type: item._class || item.object_type,
          change: item.change,
          label: item.label || item.name || item.title,
          name: item.name_given ? `${item.name_given} ${item.name_surname}` : item.name
        }))
      }
      return []
    },
    enabled: !authLoading && isAuthenticated
  })

  // Fetch latest blog posts - use sources API with tag filter
  const { data: blogPosts, isLoading: loadingBlog } = useQuery<BlogPost[]>({
    queryKey: ['blog-posts', 'latest'],
    queryFn: async () => {
      const rules = {
        rules: [
          {
            name: 'HasTag',
            values: ['Blog'],
          },
        ],
      }
      const response = await apiClient.get<any[]>(`/api/sources/?rules=${encodeURIComponent(JSON.stringify(rules))}&pagesize=3&sort=-change&locale=en&profile=all&extend=all`)
      if ('data' in response && response.data) {
        return response.data.map(source => ({
          handle: source.handle,
          gramps_id: source.gramps_id,
          title: source.title || 'Untitled',
          text: source.author || '',
          date: source.change ? new Date(source.change * 1000) : undefined,
          author: 'Admin',
          tags: source.tags || [],
          media: source.media_list || [],
          private: source.private || false
        }))
      }
      return []
    },
    enabled: !authLoading && isAuthenticated
  })

  // Fetch anniversaries (events happening today in any year) - use server-side date filtering
  const { data: anniversaries, isLoading: loadingAnniversaries } = useQuery<Anniversary[]>({
    queryKey: ['anniversaries', new Date().toDateString()],
    queryFn: async () => {
      const today = new Date()
      const month = today.getMonth() + 1
      const day = today.getDate()

      // Use server-side date filtering with dates parameter (matches original gramps-web)
      // This is 100x more efficient than fetching 1000 objects and filtering client-side
      const response = await apiClient.get<any[]>(
        `/api/events/?dates=*/${month}/${day}&profile=all&sort=-date&locale=en&pagesize=10&page=1`
      )

      if ('data' in response && response.data) {
        return response.data.map(event => {
          // Calculate years ago if year is available
          let years: number | undefined
          if (event.date?.dateval && event.date.dateval[0]) {
            years = today.getFullYear() - event.date.dateval[0]
          }

          // Determine event type and create appropriate label
          let type: 'birth' | 'death' | 'marriage' = 'birth'
          let label = event.description || event.type || 'Event'

          if (event.type === 'Birth') {
            type = 'birth'
            label = `${event.description || 'Birth'}${years ? ` (${years} years ago)` : ''}`
          } else if (event.type === 'Death') {
            type = 'death'
            label = `${event.description || 'Death'}${years ? ` (${years} years ago)` : ''}`
          } else if (event.type === 'Marriage') {
            type = 'marriage'
            label = `${event.description || 'Marriage'}${years ? ` (${years} years ago)` : ''}`
          } else {
            // Other event types
            label = `${event.type || 'Event'}${years ? ` (${years} years ago)` : ''}`
          }

          return {
            type,
            date: format(today, 'MMMM d'),
            years,
            label
          }
        })
      }
      return []
    },
    enabled: !authLoading && isAuthenticated
  })

  // Icon mapping for object types
  const getObjectIcon = (type: string) => {
    const iconMap: Record<string, any> = {
      'Person': User,
      'Family': Users,
      'Event': Calendar,
      'Place': MapPin,
      'Source': FileText,
      'Citation': Quote,
      'Repository': Building,
      'Note': StickyNote,
      'Media': Image
    }
    return iconMap[type] || FileText
  }

  const handleSetHomePerson = (grampsId: string | undefined) => {
    console.log('Setting home person:', grampsId)
    if (grampsId) {
      // Save to tree settings (matches gramps-web)
      saveHomePerson(grampsId)
      setHomePerson(grampsId)
      // Invalidate the person query to refresh data
      queryClient.invalidateQueries({ queryKey: ['person', grampsId] })
    } else {
      // Clear home person
      saveHomePerson('')
      setHomePerson(null)
    }
    setShowPersonSelector(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Home</h1>
        <p className="text-muted-foreground">Your family history dashboard</p>
      </div>

      {/* Get Started Section - Shows when database is empty */}
      {dbInfo?.object_counts?.people === 0 && permissions?.canEdit && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Get started</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-muted-foreground">
              To start building your family tree, add yourself as a person or import a family tree file.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" asChild>
                <Link href="/people/new">
                  <UserPlus className="mr-2 h-4 w-4" />
                  New Person
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/settings/administration">
                  <Download className="mr-2 h-4 w-4" />
                  Import Family Tree
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-2">

          {/* Home Person - Only show if there are people in database */}
          {dbInfo?.object_counts?.people > 0 && (
            <div>
              <h3 className="mb-4 text-lg font-semibold">Home Person</h3>
              {homePersonData ? (
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-16 w-16">
                        <AvatarFallback>
                          {(homePersonData.name_given ||
                            homePersonData.primary_name?.first_name ||
                            homePersonData.profile?.name_given ||
                            'U')?.[0]}
                          {(homePersonData.name_surname ||
                            homePersonData.primary_name?.surname_list?.[0]?.surname ||
                            homePersonData.profile?.name_surname ||
                            '')?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <Link
                          href={`/people/${homePersonData.handle}`}
                          className="text-lg font-semibold hover:underline"
                        >
                          {homePersonData.name_given ||
                           homePersonData.primary_name?.first_name ||
                           homePersonData.profile?.name_given ||
                           'Unknown'}{' '}
                          {homePersonData.name_surname ||
                           homePersonData.primary_name?.surname_list?.[0]?.surname ||
                           homePersonData.profile?.name_surname ||
                           ''}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {homePersonData.gramps_id}
                        </p>
                        {homePersonData.birth && (
                          <p className="text-sm text-muted-foreground">
                            Born: {homePersonData.birth.date?.dateval?.[0] || 'Unknown'}
                          </p>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setShowPersonSelector(true)}
                        title="Change home person"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Button variant="outline" onClick={() => setShowPersonSelector(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Set Home Person
                </Button>
              )}
            </div>
          )}

          {/* Latest Blog Posts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Latest Blog Posts
                </span>
                {permissions?.canAdd && (
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/blog/new">
                      <Edit className="mr-2 h-4 w-4" />
                      Write Post
                    </Link>
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingBlog ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : blogPosts && blogPosts.length > 0 ? (
                <div className="space-y-4">
                  {blogPosts.map((post) => (
                    <div key={post.handle} className="border-b pb-3 last:border-0">
                      <Link
                        href={`/blog/${post.handle}`}
                        className="font-semibold hover:underline"
                      >
                        {post.title}
                      </Link>
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {post.text}
                      </p>
                      {post.date && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDistanceToNow(post.date, { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  ))}
                  <Link href="/blog" className="block text-sm text-primary hover:underline">
                    View all posts →
                  </Link>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No blog posts yet. Start sharing your family stories!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Anniversaries */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cake className="h-5 w-5" />
                Today's Anniversaries
              </CardTitle>
              <CardDescription>
                {format(new Date(), 'EEEE, MMMM d, yyyy')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingAnniversaries ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : anniversaries && anniversaries.length > 0 ? (
                <div className="space-y-3">
                  {anniversaries.map((anniversary, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="rounded-full bg-primary/10 p-2">
                        {anniversary.type === 'birth' && <Cake className="h-4 w-4 text-primary" />}
                        {anniversary.type === 'death' && <Calendar className="h-4 w-4 text-muted-foreground" />}
                        {anniversary.type === 'marriage' && <Heart className="h-4 w-4 text-red-500" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{anniversary.label}</p>
                      </div>
                      {anniversary.years && (
                        <Badge variant="secondary">{anniversary.years} years</Badge>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Cake className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No anniversaries today
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">

          {/* Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dbInfo?.object_counts ? (
                  <>
                    <Link
                      href="/people"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <User className="h-4 w-4" />
                        People
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.people || 0}</Badge>
                    </Link>
                    <Link
                      href="/families"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Users className="h-4 w-4" />
                        Families
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.families || 0}</Badge>
                    </Link>
                    <Link
                      href="/events"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4" />
                        Events
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.events || 0}</Badge>
                    </Link>
                    <Link
                      href="/places"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4" />
                        Places
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.places || 0}</Badge>
                    </Link>
                    <Link
                      href="/sources"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <FileText className="h-4 w-4" />
                        Sources
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.sources || 0}</Badge>
                    </Link>
                    <Link
                      href="/citations"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Quote className="h-4 w-4" />
                        Citations
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.citations || 0}</Badge>
                    </Link>
                    <Link
                      href="/repositories"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Building className="h-4 w-4" />
                        Repositories
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.repositories || 0}</Badge>
                    </Link>
                    <Link
                      href="/notes"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <StickyNote className="h-4 w-4" />
                        Notes
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.notes || 0}</Badge>
                    </Link>
                    <Link
                      href="/media"
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-accent"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Image className="h-4 w-4" />
                        Media
                      </span>
                      <Badge variant="secondary">{dbInfo.object_counts.media || 0}</Badge>
                    </Link>
                  </>
                ) : (
                  <div className="space-y-2">
                    {[...Array(9)].map((_, i) => (
                      <Skeleton key={i} className="h-8 w-full" />
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recently Changed Objects */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Recently Changed
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingChanges ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : recentChanges && recentChanges.length > 0 ? (
                <div className="space-y-3">
                  {recentChanges.map((item) => {
                    const Icon = getObjectIcon(item.object_type)
                    const routeMap: Record<string, string> = {
                      'Person': 'people',
                      'Family': 'families',
                      'Event': 'events',
                      'Place': 'places',
                      'Source': 'sources',
                      'Citation': 'citations',
                      'Repository': 'repositories',
                      'Note': 'notes',
                      'Media': 'media'
                    }
                    const route = routeMap[item.object_type]

                    return (
                      <div key={item.handle} className="flex items-center gap-3">
                        <div className="rounded-full bg-primary/10 p-2">
                          <Icon className="h-3 w-3 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          {route ? (
                            <Link
                              href={`/${route}/${item.handle}`}
                              className="block truncate text-sm font-medium hover:underline"
                            >
                              {item.name || item.label || item.gramps_id}
                            </Link>
                          ) : (
                            <p className="truncate text-sm font-medium">
                              {item.name || item.label || item.gramps_id}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {item.object_type} • {item.change && !isNaN(item.change)
                              ? formatDistanceToNow(new Date(item.change * 1000), { addSuffix: true })
                              : 'Recently'}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                  <Link href="/search?sort=change" className="block text-sm text-primary hover:underline">
                    View all changes →
                  </Link>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Clock className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No recent changes
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Person Selector Dialog */}
      <Dialog open={showPersonSelector} onOpenChange={setShowPersonSelector}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select Home Person</DialogTitle>
            <DialogDescription>
              Choose a person to set as your home person. This person will be displayed on your dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <PersonSelector
              value={homePerson || undefined}
              onChange={handleSetHomePerson}
              placeholder="Search and select a person..."
              useGrampsId={true}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}