'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DataTable, type Column } from '@/components/data-display/data-table'
import { usePermission } from '@/contexts/auth-context'
import { useNotes } from '@/hooks/use-notes'
import { getNoteIcon, formatNotePreview, NOTE_TYPES } from '@/lib/api/notes'
import type { Note } from '@/types/models'

export default function NotesPage() {
  const router = useRouter()
  const canAdd = usePermission('canAdd')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const { data: notes = [], isLoading } = useNotes()

  // Filter notes based on search and type
  const filteredNotes = notes.filter((note: Note) => {
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch =
        note.gramps_id.toLowerCase().includes(searchLower) ||
        note.type?.toLowerCase().includes(searchLower) ||
        note.text?.string?.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    if (filterType !== 'all' && note.type !== filterType) {
      return false
    }

    return true
  })

  const columns: Column<Note>[] = [
    {
      key: 'gramps_id',
      title: 'ID',
      render: (note) => (
        <span className="font-mono text-sm text-muted-foreground">{note.gramps_id}</span>
      ),
    },
    {
      key: 'type',
      title: 'Type',
      render: (note) => (
        <div className="flex items-center gap-2">
          <span className="text-xl">{getNoteIcon(note.type)}</span>
          <span className="text-sm">{note.type || 'General'}</span>
        </div>
      ),
    },
    {
      key: 'text',
      title: 'Text Preview',
      render: (note) => (
        <span className="text-sm text-muted-foreground">{formatNotePreview(note.text)}</span>
      ),
    },
  ]

  const handleRowClick = (note: Note) => {
    router.push(`/notes/${note.handle}`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
          <p className="text-muted-foreground">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'} in your
            collection
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="/notes/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Note
            </Link>
          </Button>
        )}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by ID, type, or text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {NOTE_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {getNoteIcon(type)} {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredNotes}
        isLoading={isLoading}
        emptyMessage="No notes found. Add your first note to get started!"
        onRowClick={handleRowClick}
        pageSize={20}
      />
    </div>
  )
}
