'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Edit, Users, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { usePermission } from '@/contexts/auth-context'
import { useFamily } from '@/hooks/use-families'
import { usePerson } from '@/hooks/use-people'
import { getFamilyDisplayName, getRelationshipLabel } from '@/lib/api/families'
import { CitationsManager } from '@/components/entity/citations-manager'
import { NotesManager } from '@/components/entity/notes-manager'
import { MediaManager } from '@/components/entity/media-manager'
import { TagsManager } from '@/components/entity/tags-manager'
import { t } from '@/lib/i18n'

interface FamilyPageProps {
  params: Promise<{ handle: string }>
}

// Component to fetch and display person name
function PersonName({ handle }: { handle?: string }) {
  const { data: person } = usePerson(handle || '', { enabled: !!handle })
  if (!handle || !person) return <span className="text-muted-foreground">{t('Unknown')}</span>
  return (
    <Link href={`/people/${handle}`} className="text-primary hover:underline">
      {person.name_given} {person.name_surname}
    </Link>
  )
}

export default function FamilyPage({ params }: FamilyPageProps) {
  const { handle } = use(params)
  const canEdit = usePermission('canEdit')

  // Fetch family data from API
  const { data: family, isLoading, error } = useFamily(handle)

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p className="text-muted-foreground">{t('Loading family...')}</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error || !family) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-2xl font-bold">{t('Family not found')}</h2>
          <p className="mb-4 text-muted-foreground">
            {error ? t('Failed to load family data.') : t("The family you're looking for doesn't exist.")}
          </p>
          <Button asChild>
            <Link href="/families">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('Back to Families')}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const children = family.child_ref_list || []
  const relationshipLabel = getRelationshipLabel(family.relationship)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/families">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('Back')}
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t('Family')}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {family.gramps_id}
            </Badge>
            {relationshipLabel && <Badge>{relationshipLabel}</Badge>}
          </div>
        </div>
        {canEdit && (
          <Button asChild>
            <Link href={`/families/${handle}/edit`}>
              <Edit className="mr-2 h-4 w-4" />
              {t('Edit')}
            </Link>
          </Button>
        )}
      </div>

      <Separator />

      {/* Family Details */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {t('Parents')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {family.father_handle && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Father')}</dt>
                <dd className="text-base">
                  <PersonName handle={family.father_handle} />
                </dd>
              </div>
            )}
            {family.mother_handle && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Mother')}</dt>
                <dd className="text-base">
                  <PersonName handle={family.mother_handle} />
                </dd>
              </div>
            )}
            {!family.father_handle && !family.mother_handle && (
              <p className="text-sm text-muted-foreground">{t('No parents recorded')}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              {t('Relationship')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">{t('Type')}</dt>
                <dd className="text-base">{relationshipLabel || t('Unknown')}</dd>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {t('Children ({n})', { n: children.length })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {children.length > 0 ? (
              <div className="space-y-2">
                {children.map((child, index) => (
                  <div
                    key={child.ref}
                    className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent"
                  >
                    <div>
                      <p className="font-medium">
                        {index + 1}. <PersonName handle={child.ref} />
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/people/${child.ref}`}>{t('View')}</Link>
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('No children recorded')}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Entity Managers */}
      <CitationsManager
        citations={family.citation_list?.map((ref) => ref.ref) || []}
        readOnly
      />

      <NotesManager notes={family.note_list?.map((ref) => ref.ref) || []} readOnly />

      <MediaManager media={family.media_list?.map((ref) => ref.ref) || []} readOnly />

      <TagsManager tags={family.tags || []} readOnly />
    </div>
  )
}
