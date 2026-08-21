'use client'

/**
 * The full editor for one person — a column of independently saved sections.
 *
 * Each section owns a few fields and does its own read-modify-write against
 * the freshest fetch (PUT replaces the whole record, so one mega-save would
 * chain many non-atomic writes and lie about what landed). The page's job is
 * resolving the route, gating on permission, and passing the person down.
 */

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { usePersonRef } from '@/hooks/use-people'
import { useAuth } from '@/contexts/auth-context'
import { personName } from '@/lib/people/person-name'
import { IdentitySection } from '@/components/people/edit/identity-section'
import { VitalEventsSection } from '@/components/people/edit/vital-events-section'
import { NotesSection } from '@/components/people/edit/notes-section'
import { PortraitButton } from '@/components/people/portrait-button'
import { ExtrasSection } from '@/components/people/edit/extras-section'
import { TagsSection } from '@/components/people/edit/tags-section'
import { DangerZone } from '@/components/people/edit/danger-zone'
import { t } from '@/lib/i18n'

interface EditPersonPageProps {
  params: Promise<{ handle: string }>
}

export default function EditPersonPage({ params }: EditPersonPageProps) {
  // The tree links here by Gramps ID (`/people/I2157/edit`), so the segment
  // is a reference, not necessarily a handle — resolve, then every section
  // writes using the person's REAL handle: `PUT /api/people/I2157` is a 404.
  const { handle: ref } = use(params)
  const auth = useAuth()

  const { data: person, isLoading: fetchLoading, isFetching, error } = usePersonRef(ref)

  if (fetchLoading || auth.isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">{t('Loading person...')}</p>
        </div>
      </div>
    )
  }

  // The Gramps API would refuse the writes anyway — this gate just says so
  // up front instead of after someone has typed.
  if (!auth.hasPermission('canEdit')) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('View only')}</h2>
          <p className="mb-4 text-muted-foreground">
            {t("Your role in this family doesn't include editing records.")}
          </p>
          <Button asChild>
            <Link href={`/people/${ref}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to profile')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  if (error || !person) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Person not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {error ? t('Failed to load person data.') : t('This person does not exist.')}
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/people/${person.handle}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('Back to profile')}
          </Link>
        </Button>
        {/* The portrait sits with the name, and opens the photos — a person's
            picture belongs beside who they are, not filed as its own section
            six cards down. Permission is already settled above, so it is
            always the editable form here. */}
        <div className="flex items-start gap-4">
          <PortraitButton person={person} canEdit refreshing={isFetching} size={88} />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {personName(person) || t('Edit Person')}
              </h1>
              <Badge variant="outline" className="font-mono">
                {person.gramps_id}
              </Badge>
            </div>
            <p className="text-muted-foreground">{t('Each section saves on its own.')}</p>
          </div>
        </div>
      </div>

      <IdentitySection person={person} refreshing={isFetching} />
      <VitalEventsSection person={person} refreshing={isFetching} />
      <NotesSection person={person} refreshing={isFetching} />
      <ExtrasSection person={person} refreshing={isFetching} />
      <TagsSection person={person} refreshing={isFetching} />
      <DangerZone person={person} />
    </div>
  )
}
