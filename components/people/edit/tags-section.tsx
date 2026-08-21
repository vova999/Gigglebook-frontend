'use client'

/**
 * Tags on the person. `tag_list` holds handles; the names live in Tag rows
 * under /api/tags/. Adding a name reuses an existing tag case-insensitively
 * or mints one, then rewrites the person's list.
 */

import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { TagsManager } from '@/components/entity/tags-manager'
import { getTags, findOrCreateTag } from '@/lib/api/tags'
import { withTagHandles } from '@/lib/people/edit-lists'
import { useUpdatePerson } from '@/hooks/use-people'
import { EditSection } from './section'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

export function TagsSection({ person, refreshing }: { person: Person; refreshing?: boolean }) {
  const queryClient = useQueryClient()
  const updatePerson = useUpdatePerson()
  const [error, setError] = React.useState<string | null>(null)

  const { data: allTags = [] } = useQuery({ queryKey: ['tags'], queryFn: getTags })

  const handles = React.useMemo(() => person.tag_list ?? [], [person.tag_list])
  const names = React.useMemo(
    () =>
      handles.map(
        (handle) => allTags.find((tag) => tag.handle === handle)?.name ?? handle
      ),
    [handles, allTags]
  )

  const busy = updatePerson.isPending || !!refreshing

  const add = async (name: string) => {
    setError(null)
    try {
      const tag = await findOrCreateTag(name)
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      if (!tag.handle || handles.includes(tag.handle)) return
      await updatePerson.mutateAsync({
        handle: person.handle,
        data: withTagHandles(person, [...handles, tag.handle]),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not add the tag.'))
    }
  }

  const remove = async (name: string) => {
    setError(null)
    try {
      const index = names.indexOf(name)
      if (index === -1) return
      await updatePerson.mutateAsync({
        handle: person.handle,
        data: withTagHandles(
          person,
          handles.filter((_, i) => i !== index)
        ),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not remove the tag.'))
    }
  }

  return (
    <EditSection title={t('Tags')} description={t('Labels shared across the whole tree.')}>
      <TagsManager tags={names} onAdd={busy ? undefined : add} onRemove={busy ? undefined : remove} />
      {error && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </EditSection>
  )
}
