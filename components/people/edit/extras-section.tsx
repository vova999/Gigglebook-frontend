'use client'

/**
 * Attributes and links — free-form key/value facts ("Occupation: fisherman")
 * and web addresses, both lists living directly on the Person row and saved
 * together in one read-modify-write.
 */

import * as React from 'react'
import { Loader2, Save, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AttributeEditor } from '@/components/forms/attribute-editor'
import { UrlEditor } from '@/components/forms/url-editor'
import { useUpdatePerson } from '@/hooks/use-people'
import { EditSection } from './section'
import type { Person } from '@/types/models'
import type { Attribute, Url } from '@/lib/schemas'
import { t } from '@/lib/i18n'

export function ExtrasSection({ person, refreshing }: { person: Person; refreshing?: boolean }) {
  const updatePerson = useUpdatePerson()

  const [attributes, setAttributes] = React.useState<Attribute[]>(
    () => (person.attribute_list ?? []) as unknown as Attribute[]
  )
  const [urls, setUrls] = React.useState<Url[]>(() => (person.urls ?? []) as unknown as Url[])
  const [dirty, setDirty] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Follow refetches until the user starts editing.
  React.useEffect(() => {
    if (dirty) return
    setAttributes((person.attribute_list ?? []) as unknown as Attribute[])
    setUrls((person.urls ?? []) as unknown as Url[])
  }, [person, dirty])

  const save = async () => {
    setError(null)
    try {
      await updatePerson.mutateAsync({
        handle: person.handle,
        data: {
          ...person,
          attribute_list: attributes as unknown as Person['attribute_list'],
          urls: urls as unknown as Person['urls'],
        },
      })
      setDirty(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not save.'))
    }
  }

  const busy = updatePerson.isPending

  return (
    <EditSection
      title={t('Facts & links')}
      description={t('Occupation, cause of death, a website — anything with a name and a value.')}
    >
      <AttributeEditor
        value={attributes}
        onChange={(next) => {
          setDirty(true)
          setAttributes(next)
        }}
        disabled={busy}
      />
      <div className="border-t pt-4">
        <UrlEditor
          value={urls}
          onChange={(next) => {
            setDirty(true)
            setUrls(next)
          }}
          disabled={busy}
        />
      </div>

      {error && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex justify-end border-t pt-4">
        <Button type="button" onClick={save} disabled={busy || refreshing || !dirty}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {busy ? t('Saving…') : t('Save facts & links')}
        </Button>
      </div>
    </EditSection>
  )
}
