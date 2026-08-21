/**
 * Notes Manager Component
 * Attach and manage notes on any entity
 */

'use client'

import * as React from 'react'
import Link from 'next/link'
import { Plus, FileText, X, ExternalLink } from 'lucide-react'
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
import { useNote } from '@/hooks/use-notes'
import { getNoteIcon } from '@/lib/api/notes'
import { t } from '@/lib/i18n'

export interface NotesManagerProps {
  notes: string[] // Array of note handles
  onAdd?: (noteHandle: string) => void
  onRemove?: (noteHandle: string) => void
  readOnly?: boolean
  className?: string
}

// Component to display a single note
function NoteItem({
  handle,
  onRemove,
  readOnly,
}: {
  handle: string
  onRemove?: () => void
  readOnly?: boolean
}) {
  const { data: note } = useNote(handle)

  if (!note) {
    return (
      <div className="flex items-center justify-between rounded-lg border p-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{t('Loading...')}</span>
        </div>
      </div>
    )
  }

  const notePreview = note.text?.string
    ? note.text.string.substring(0, 100) + (note.text.string.length > 100 ? '...' : '')
    : 'No content'

  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="flex flex-1 items-start gap-3">
        <span className="mt-0.5 text-lg">{getNoteIcon(note.type)}</span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Link href={`/notes/${note.handle}`} className="text-sm font-medium hover:underline">
              {note.gramps_id}
            </Link>
            <ExternalLink className="h-3 w-3" />
            {note.type && (
              <Badge variant="secondary" className="text-xs">
                {t(note.type)}
              </Badge>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{notePreview}</p>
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

export function NotesManager({
  notes,
  onAdd,
  onRemove,
  readOnly = false,
  className,
}: NotesManagerProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {t('Notes')}
            {notes.length > 0 && <Badge variant="secondary">{notes.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link href="/notes/new">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Create Note')}
                </Link>
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {notes.length > 0 ? (
          <div className="space-y-2">
            {notes.map((noteHandle) => (
              <NoteItem
                key={noteHandle}
                handle={noteHandle}
                onRemove={onRemove && !readOnly ? () => onRemove(noteHandle) : undefined}
                readOnly={readOnly}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No notes attached')}</p>
        )}
      </CardContent>
    </Card>
  )
}
