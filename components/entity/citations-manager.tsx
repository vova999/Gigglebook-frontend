/**
 * Citations Manager Component
 * Attach and manage citations on any entity
 */

'use client'

import * as React from 'react'
import Link from 'next/link'
import { Plus, Quote, X, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CitationSelector } from '@/components/forms/citation-selector'
import { useCitation } from '@/hooks/use-citations'
import { useSource } from '@/hooks/use-sources'
import { t } from '@/lib/i18n'

export interface CitationsManagerProps {
  citations: string[] // Array of citation handles
  onAdd?: (citationHandle: string) => void
  onRemove?: (citationHandle: string) => void
  readOnly?: boolean
  className?: string
}

// Component to display a single citation with source info
function CitationItem({
  handle,
  onRemove,
  readOnly,
}: {
  handle: string
  onRemove?: () => void
  readOnly?: boolean
}) {
  const { data: citation } = useCitation(handle)
  const { data: source } = useSource(citation?.source_handle || '', {
    enabled: !!citation?.source_handle,
  })

  if (!citation) {
    return (
      <div className="flex items-center justify-between rounded-lg border p-3">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{t('Loading...')}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="flex flex-1 items-start gap-3">
        <Quote className="mt-0.5 h-4 w-4 text-muted-foreground" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/citations/${citation.handle}`}
              className="text-sm font-medium hover:underline"
            >
              {citation.gramps_id}
            </Link>
            <ExternalLink className="h-3 w-3" />
          </div>
          {source && (
            <Link
              href={`/sources/${source.handle}`}
              className="text-xs text-muted-foreground hover:underline"
            >
              {source.title || source.gramps_id}
            </Link>
          )}
          {citation.page && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t('Page: {page}', { page: citation.page })}
            </p>
          )}
        </div>
      </div>
      {!readOnly && onRemove && (
        <Button variant="ghost" size="sm" onClick={onRemove}>
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}

export function CitationsManager({
  citations,
  onAdd,
  onRemove,
  readOnly = false,
  className,
}: CitationsManagerProps) {
  const [open, setOpen] = React.useState(false)
  const [selectedCitation, setSelectedCitation] = React.useState<string>()

  const handleAdd = () => {
    if (selectedCitation && onAdd) {
      onAdd(selectedCitation)
      setSelectedCitation(undefined)
      setOpen(false)
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Quote className="h-5 w-5" />
            {t('Citations')}
            {citations.length > 0 && <Badge variant="secondary">{citations.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Add Citation')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('Add Citation')}</DialogTitle>
                  <DialogDescription>
                    {t('Select a citation to attach to this entity')}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <CitationSelector
                    value={selectedCitation}
                    onChange={setSelectedCitation}
                    excludeHandles={citations}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setOpen(false)}>
                      {t('Cancel')}
                    </Button>
                    <Button onClick={handleAdd} disabled={!selectedCitation}>
                      {t('Add Citation')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {citations.length > 0 ? (
          <div className="space-y-2">
            {citations.map((citationHandle) => (
              <CitationItem
                key={citationHandle}
                handle={citationHandle}
                onRemove={
                  onRemove && !readOnly ? () => onRemove(citationHandle) : undefined
                }
                readOnly={readOnly}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No citations attached')}</p>
        )}
      </CardContent>
    </Card>
  )
}
