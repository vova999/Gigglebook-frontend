'use client'

import { use, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Users, Calendar, MapPin, Image as ImageIcon, FileText, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/contexts/auth-context'
import { usePerson, usePersonRef } from '@/hooks/use-people'
import { useFamily } from '@/hooks/use-families'
import { useMediaObject } from '@/hooks/use-media'
import { getPersonName, getPersonBirthYear, getPersonDeathYear, getGenderLabel, hasProfileEvent, profileEventPlace } from '@/lib/api/people'
import { mediaApi, isMediaImage } from '@/lib/api/media'
import { lunarEcho, lunarLabel } from '@/lib/dates/lunar'
import { lunarReadingOf } from '@/lib/dates/lunar-attribute'
import { vitalEventHandle } from '@/lib/people/edit-events'
import { useEvent } from '@/hooks/use-events'
import { formatDateLike } from '@/lib/home/gramps-dates'
import { CitationsManager } from '@/components/entity/citations-manager'
import { NotesManager } from '@/components/entity/notes-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { PersonMemories } from '@/components/home/person-memories'
import { IdentityClaim } from '@/components/people/identity-claim'
import { PortraitButton } from '@/components/people/portrait-button'
import { t } from '@/lib/i18n'

interface PersonPageProps {
  params: Promise<{ handle: string }>
}

// Component to display a person's family (as child)
function ParentFamily({ familyHandle }: { familyHandle: string }) {
  const { data: family } = useFamily(familyHandle)
  const { data: father } = usePerson(family?.father_handle || '', { enabled: !!family?.father_handle })
  const { data: mother } = usePerson(family?.mother_handle || '', { enabled: !!family?.mother_handle })

  if (!family) return <div className="text-sm text-muted-foreground">{t('Loading...')}</div>

  return (
    <div className="rounded-lg border p-4">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-medium">{t('Parents')}</h4>
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/families/${family.handle}`}>{t('View Family')}</Link>
        </Button>
      </div>
      <div className="space-y-2 text-sm">
        {father && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('Father:')}</span>
            <Link href={`/people/${father.handle}`} className="text-primary hover:underline">
              {getPersonName(father)}
            </Link>
          </div>
        )}
        {mother && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('Mother:')}</span>
            <Link href={`/people/${mother.handle}`} className="text-primary hover:underline">
              {getPersonName(mother)}
            </Link>
          </div>
        )}
        {!father && !mother && (
          <span className="text-muted-foreground">{t('No parents recorded')}</span>
        )}
      </div>
    </div>
  )
}

// Component to display media item
function MediaItem({ mediaHandle }: { mediaHandle: string }) {
  const { data: media } = useMediaObject(mediaHandle)

  if (!media) return <div className="h-48 animate-pulse rounded-lg bg-muted" />

  const isImage = isMediaImage(media)
  const thumbnailUrl = isImage ? mediaApi.getMediaThumbnailUrl(media.handle, 400) : null

  return (
    <Link href={`/media/${media.handle}`} className="group block">
      <div className="overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={media.desc || t('Media')}
            className="h-48 w-full object-cover transition-transform group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-48 items-center justify-center bg-muted">
            <ImageIcon className="h-12 w-12 text-muted-foreground" />
          </div>
        )}
        <div className="p-3">
          <p className="truncate font-medium">{media.desc || media.path || media.gramps_id}</p>
          {media.mime && <p className="text-xs text-muted-foreground">{media.mime}</p>}
        </div>
      </div>
    </Link>
  )
}

// Component to display a person's family (as spouse)
function SpouseFamily({ familyHandle, personHandle }: { familyHandle: string; personHandle: string }) {
  const { data: family } = useFamily(familyHandle)
  const spouseHandle = family?.father_handle === personHandle ? family?.mother_handle : family?.father_handle
  const { data: spouse } = usePerson(spouseHandle || '', { enabled: !!spouseHandle })

  if (!family) return <div className="text-sm text-muted-foreground">{t('Loading...')}</div>

  const children = family.child_ref_list || []

  return (
    <div className="rounded-lg border p-4">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-medium">
          {spouse ? getPersonName(spouse) : t('Family')}
        </h4>
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/families/${family.handle}`}>{t('View Family')}</Link>
        </Button>
      </div>
      <div className="space-y-2 text-sm">
        {spouse && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('Spouse:')}</span>
            <Link href={`/people/${spouse.handle}`} className="text-primary hover:underline">
              {getPersonName(spouse)}
            </Link>
          </div>
        )}
        {children.length > 0 && (
          <div>
            <span className="text-muted-foreground">
              {children.length === 1 ? t('1 child') : t('{n} children', { n: children.length })}
            </span>
          </div>
        )}
        {family.relationship && (
          <Badge variant="secondary" className="text-xs">
            {family.relationship}
          </Badge>
        )}
      </div>
    </div>
  )
}

export default function PersonPage({ params }: PersonPageProps) {
  // The URL may carry a handle OR a Gramps ID — the tree links people by
  // Gramps ID, and that is what a person would bookmark.
  const { handle: ref } = use(params)
  const canEdit = usePermission('canEdit')
  const [activeTab, setActiveTab] = useState('overview')

  // Fetch person data from API with profile
  const { data: person, isLoading, isFetching, error } = usePersonRef(ref, { profile: true })
  // Everything downstream (claims, edit, relatives) needs the real handle.
  const handle = person?.handle ?? ref

  // The profile carries no attributes, so the stated lunar date (when a
  // family entered one) lives only on the vital Event rows — fetch them.
  const birthEventHandle = vitalEventHandle(person, 'birth')
  const deathEventHandle = vitalEventHandle(person, 'death')
  const { data: birthEvent } = useEvent(birthEventHandle ?? '', !!birthEventHandle)
  const { data: deathEvent } = useEvent(deathEventHandle ?? '', !!deathEventHandle)

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">{t('Loading person...')}</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !person) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Person not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {error ? t('Failed to load person data.') : t("The person you're looking for doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/people">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to People')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const fullName = getPersonName(person)
  const birthYear = getPersonBirthYear(person)
  const deathYear = getPersonDeathYear(person)
  const gender = getGenderLabel(person.gender ?? 0)

  // The profile serves dates as ISO strings ("1975-04-30") — machine words.
  // Read the parts back into "30 April 1975"; a free-text date that has no
  // parts shows verbatim, and only then does the year stand in.
  const profileDate = (date: unknown, year: number | null): string =>
    formatDateLike(date) ||
    (typeof date === 'string' ? date.trim() : '') ||
    (year ? String(year) : '') ||
    t('Date unknown')

  // The stated lunar date outranks derivation; while the event is still
  // loading (or none exists) the profile date's derived echo stands in.
  const lunarLineOf = (event: unknown, profileDateLike: unknown): string | null => {
    if (event && typeof event === 'object') {
      const reading = lunarReadingOf(event as { date?: unknown; attribute_list?: unknown })
      return reading ? lunarLabel(reading.lunar) : null
    }
    return lunarEcho(profileDateLike)
  }
  const birthLunar = lunarLineOf(birthEvent, person.profile?.birth?.date)
  const deathLunar = lunarLineOf(deathEvent, person.profile?.death?.date)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/people">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('Back')}
          </Link>
        </Button>
        <div className="flex items-start gap-4">
          {/* The portrait doubles as the way to change it — see PortraitButton. */}
          <PortraitButton person={person} canEdit={canEdit} refreshing={isFetching} size={104} />
          <div className="flex-1 space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">{fullName}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono">
                {person.gramps_id}
              </Badge>
              <Badge>{gender}</Badge>
              {birthYear && deathYear && (
                <Badge variant="secondary">
                  {birthYear} - {deathYear}
                </Badge>
              )}
              {birthYear && !deathYear && (
                <Badge variant="secondary">{t('b. {year}', { year: birthYear })}</Badge>
              )}
            </div>
            {/* Who is this record, among the living members? */}
            <IdentityClaim
              personHandle={handle}
              deceased={hasProfileEvent(person.profile?.death)}
            />
          </div>
          {canEdit && (
            <Button asChild>
              <Link href={`/people/${handle}/edit`}>
                <Edit className="mr-2 h-4 w-4" />
                {t('Edit')}
              </Link>
            </Button>
          )}
        </div>
      </div>

      <Separator />

      {/* Tabbed Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">{t('Overview')}</TabsTrigger>
          <TabsTrigger value="memories">{t('Memories')}</TabsTrigger>
          <TabsTrigger value="events">{t('Events')}</TabsTrigger>
          <TabsTrigger value="families">{t('Families')}</TabsTrigger>
          <TabsTrigger value="media">{t('Media')}</TabsTrigger>
          <TabsTrigger value="references">{t('References')}</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {t('Personal Information')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Full Name')}</dt>
                  <dd className="text-base">{fullName}</dd>
                </div>
                {person.name_nick && (
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">{t('Nickname')}</dt>
                    <dd className="text-base">{person.name_nick}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-sm font-medium text-muted-foreground">{t('Gender')}</dt>
                  <dd className="text-base">{gender}</dd>
                </div>
              </CardContent>
            </Card>

            {/* Life Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {t('Life Summary')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {birthYear && (
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">{t('Birth')}</dt>
                    <dd className="text-base">{birthYear}</dd>
                  </div>
                )}
                {deathYear && (
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">{t('Death')}</dt>
                    <dd className="text-base">{deathYear}</dd>
                  </div>
                )}
                {!birthYear && !deathYear && (
                  <p className="text-sm text-muted-foreground">{t('No life events recorded')}</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>{t('Quick Actions')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {/* `?person=` is a GRAMPS ID, not a handle: the tree resolves
                    its root through Gramps filter rules, which only accept
                    IDs. This route's segment is usually a handle (every list
                    and search result links by handle), so pass the loaded
                    person's ID rather than whatever the URL happened to
                    carry. See `peopleApi.resolvePerson`. */}
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/tree?person=${person.gramps_id}`}>
                    <Users className="mr-2 h-4 w-4" />
                    {t('View in Tree')}
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  {/* The fan chart is a view OF the tree page; there is no
                      standalone /charts/fan route. */}
                  <Link href={`/tree?person=${person.gramps_id}&view=fan`}>
                    <Calendar className="mr-2 h-4 w-4" />
                    {t('Fan Chart')}
                  </Link>
                </Button>
                <Button variant="outline" size="sm" disabled>
                  <MapPin className="mr-2 h-4 w-4" />
                  {t('Show on Map')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Memories Tab — the social layer's Memory Wall */}
        <TabsContent value="memories">
          <PersonMemories handle={handle} name={fullName} />
        </TabsContent>

        {/* Events Tab */}
        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t('Life Events')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {hasProfileEvent(person.profile?.birth) && (
                  <div className="border-b pb-4">
                    <dt className="text-sm font-medium text-muted-foreground">{t('Birth')}</dt>
                    <dd className="mt-1 text-base">
                      {profileDate(person.profile?.birth?.date, birthYear)}
                    </dd>
                    {birthLunar && (
                      <dd className="mt-0.5 text-sm text-muted-foreground">{birthLunar}</dd>
                    )}
                    {profileEventPlace(person.profile?.birth) && (
                      <dd className="mt-1 text-sm text-muted-foreground">
                        <MapPin className="mr-1 inline h-3 w-3" />
                        {profileEventPlace(person.profile?.birth)}
                      </dd>
                    )}
                  </div>
                )}
                {hasProfileEvent(person.profile?.death) && (
                  <div className="border-b pb-4">
                    <dt className="text-sm font-medium text-muted-foreground">{t('Death')}</dt>
                    <dd className="mt-1 text-base">
                      {profileDate(person.profile?.death?.date, deathYear)}
                    </dd>
                    {deathLunar && (
                      <dd className="mt-0.5 text-sm text-muted-foreground">{deathLunar}</dd>
                    )}
                    {profileEventPlace(person.profile?.death) && (
                      <dd className="mt-1 text-sm text-muted-foreground">
                        <MapPin className="mr-1 inline h-3 w-3" />
                        {profileEventPlace(person.profile?.death)}
                      </dd>
                    )}
                  </div>
                )}
                {!hasProfileEvent(person.profile?.birth) && !hasProfileEvent(person.profile?.death) && (
                  <p className="text-sm text-muted-foreground">{t('No events recorded')}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Families Tab */}
        <TabsContent value="families" className="space-y-6">
          {/* Parent Families */}
          {person.parent_family_list && person.parent_family_list.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {t('Parents')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {person.parent_family_list.map((familyRef) => (
                  <ParentFamily key={familyRef.ref} familyHandle={familyRef.ref} />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Spouse Families */}
          {person.family_list && person.family_list.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  {t('Spouses & Children')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {person.family_list.map((familyRef) => (
                  <SpouseFamily
                    key={familyRef.ref}
                    familyHandle={familyRef.ref}
                    personHandle={handle}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* No families */}
          {(!person.family_list || person.family_list.length === 0) &&
            (!person.parent_family_list || person.parent_family_list.length === 0) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {t('Family Relationships')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{t('No family relationships recorded')}</p>
                </CardContent>
              </Card>
            )}
        </TabsContent>

        {/* Media Tab */}
        <TabsContent value="media">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                {t('Media Gallery ({n})', { n: person.media_list?.length || 0 })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {person.media_list && person.media_list.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {person.media_list.map((mediaRef) => (
                    <MediaItem key={mediaRef.ref} mediaHandle={mediaRef.ref} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t('No media attached')}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* References Tab */}
        <TabsContent value="references" className="space-y-6">
          <CitationsManager
            citations={person.citation_list?.map((ref) => ref.ref) || []}
            readOnly
          />
          {/* note_list is a list of handles on the wire, not ref objects */}
          <NotesManager notes={person.note_list || []} readOnly />
          <TagsManager tags={person.tags || []} readOnly />
        </TabsContent>
      </Tabs>
    </div>
  )
}
