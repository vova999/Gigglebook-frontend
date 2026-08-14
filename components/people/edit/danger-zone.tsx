'use client'

/**
 * Deleting a person — kept at the very bottom, in its own bordered card, so
 * the one irreversible action on the page never sits next to a Save button.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useDeletePerson } from '@/hooks/use-people'
import type { Person } from '@/types/models'

export function DangerZone({ person }: { person: Person }) {
  const router = useRouter()
  const deletePerson = useDeletePerson()

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this person? This action cannot be undone.')) {
      return
    }
    try {
      await deletePerson.mutateAsync(person.handle)
      router.push('/people')
    } catch (error) {
      // Error toast is handled by useDeletePerson.
      console.error('Failed to delete person:', error)
    }
  }

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-destructive">Danger zone</CardTitle>
        <CardDescription>
          Removes this person from the tree. Their events stay behind as unlinked records.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deletePerson.isPending}>
          <Trash2 className="mr-2 h-4 w-4" />
          {deletePerson.isPending ? 'Deleting…' : 'Delete this person'}
        </Button>
      </CardContent>
    </Card>
  )
}
