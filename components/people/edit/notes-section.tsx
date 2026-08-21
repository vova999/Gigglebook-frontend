'use client'

/**
 * The person's notes — the family's own words, so fully editable here.
 *
 * Notes are separate rows the person references by handle. Adding writes the
 * Note first, then rewrites the person's `note_list`; removing only detaches
 * the reference (a note may be shared with other records); editing rewrites
 * the Note row itself and never touches the person.
 */

import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Loader2, Pencil, Plus, TriangleAlert, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { apiClient } from '@/lib/api/client'
import { createdIn, unwrap, type TransactionRecord } from '@/lib/api/transactions'
import { withNoteHandles } from '@/lib/people/edit-lists'
import { useUpdatePerson } from '@/hooks/use-people'
import { EditSection } from './section'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

interface NoteRow {
  handle?: string
  type?: string
  text?: { _class?: string; string?: string; tags?: unknown[] }
  [key: string]: unknown
}

const fetchNote = async (handle: string): Promise<NoteRow> =>
  unwrap(await apiClient.get<NoteRow>(`/api/notes/${handle}`), 'read the note')

const noteString = (note: NoteRow | undefined): string => note?.text?.string ?? ''

function NoteCard({
  handle,
  onEdit,
  onDetach,
  disabled,
}: {
  handle: string
  onEdit: (handle: string) => void
  onDetach: (handle: string) => void
  disabled: boolean
}) {
  const { data: note, isLoading, error } = useQuery({
    queryKey: ['note', handle],
    queryFn: () => fetchNote(handle),
  })

  return (
    <div className="rounded-md border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">{t('Loading note…')}</p>
          ) : error ? (
            <p className="text-sm text-destructive">{t('Could not load this note.')}</p>
          ) : (
            <>
              {typeof note?.type === 'string' && note.type && (
                <Badge variant="outline" className="mb-1.5">
                  {note.type}
                </Badge>
              )}
              <p className="whitespace-pre-wrap text-sm">
                {noteString(note).slice(0, 400) || <em>{t('Empty note')}</em>}
                {noteString(note).length > 400 && '…'}
              </p>
            </>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEdit(handle)}
            disabled={disabled || isLoading || !!error}
            aria-label={t('Edit note')}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDetach(handle)}
            disabled={disabled}
            aria-label={t('Remove from this person')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function NotesSection({ person, refreshing }: { person: Person; refreshing?: boolean }) {
  const queryClient = useQueryClient()
  const updatePerson = useUpdatePerson()
  const handles = React.useMemo(() => person.note_list ?? [], [person.note_list])

  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  // The dialog serves both roles: a handle means editing, null means composing.
  const [editing, setEditing] = React.useState<{ handle: string | null; text: string } | null>(null)
  const [editingStyled, setEditingStyled] = React.useState(false)

  const openCompose = () => {
    setEditing({ handle: null, text: '' })
    setEditingStyled(false)
  }

  const openEdit = async (handle: string) => {
    try {
      const note = await queryClient.fetchQuery({
        queryKey: ['note', handle],
        queryFn: () => fetchNote(handle),
      })
      setEditingStyled(Array.isArray(note.text?.tags) && note.text.tags.length > 0)
      setEditing({ handle, text: noteString(note) })
    } catch {
      setError(t('Could not load that note for editing.'))
    }
  }

  const saveDialog = async () => {
    if (!editing || busy) return
    const text = editing.text.trim()
    if (!text) return
    setBusy(true)
    setError(null)
    try {
      if (editing.handle === null) {
        // New note: create the row, then point the person at it.
        const txn = unwrap(
          await apiClient.post<TransactionRecord[]>('/api/notes/', {
            _class: 'Note',
            text: { _class: 'StyledText', string: text },
            type: 'Person Note',
          }),
          'create the note'
        )
        const handle = createdIn(txn, 'Note').handle
        await updatePerson.mutateAsync({
          handle: person.handle,
          data: withNoteHandles(person, [...handles, handle]),
        })
      } else {
        // Read-modify-write the Note row. Styling spans index into the old
        // text, so a text edit drops them rather than corrupting them.
        const note = await fetchNote(editing.handle)
        unwrap(
          await apiClient.put<TransactionRecord[]>(`/api/notes/${editing.handle}`, {
            ...note,
            text: { _class: 'StyledText', string: text },
          }),
          'update the note'
        )
        queryClient.invalidateQueries({ queryKey: ['note', editing.handle] })
        toast.success(t('Note saved'))
      }
      setEditing(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not save the note.'))
    } finally {
      setBusy(false)
    }
  }

  const detach = async (handle: string) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await updatePerson.mutateAsync({
        handle: person.handle,
        data: withNoteHandles(
          person,
          handles.filter((noteHandle) => noteHandle !== handle)
        ),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not remove the note.'))
    } finally {
      setBusy(false)
    }
  }

  const disabled = busy || updatePerson.isPending || !!refreshing

  return (
    <EditSection
      title={t('Notes')}
      description={t("Whatever the family knows — work, where they lived, how they're remembered.")}
    >
      {handles.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('No notes yet.')}</p>
      )}
      {handles.map((handle) => (
        <NoteCard
          key={handle}
          handle={handle}
          onEdit={openEdit}
          onDetach={detach}
          disabled={disabled}
        />
      ))}

      {error && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex justify-end border-t pt-4">
        <Button type="button" variant="outline" onClick={openCompose} disabled={disabled}>
          <Plus className="mr-2 h-4 w-4" />
          {t('Add a note')}
        </Button>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && !busy && setEditing(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editing?.handle ? t('Edit note') : t('Add a note')}</DialogTitle>
            <DialogDescription>
              {editing?.handle
                ? editingStyled
                  ? t('This note carries text styling from Gramps desktop — saving here will keep the words and drop the styling.')
                  : t('The note is shared wherever it is attached; this edits it everywhere.')
                : t('Recorded as a Person Note on their page.')}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={editing?.text ?? ''}
            onChange={(e) => setEditing((prev) => (prev ? { ...prev, text: e.target.value } : prev))}
            rows={6}
            placeholder={t('She ran the market stall in Hội An for forty years…')}
            disabled={busy}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
              {t('Cancel')}
            </Button>
            <Button
              type="button"
              onClick={saveDialog}
              disabled={busy || !editing?.text.trim()}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {busy ? t('Saving…') : t('Save note')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </EditSection>
  )
}
