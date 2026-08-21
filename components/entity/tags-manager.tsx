/**
 * Tags Manager Component
 * Assign and manage tags on any entity
 */

'use client'

import * as React from 'react'
import { Plus, Tag, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { t } from '@/lib/i18n'

export interface TagsManagerProps {
  tags: string[] // Array of tag names
  onAdd?: (tag: string) => void
  onRemove?: (tag: string) => void
  readOnly?: boolean
  className?: string
}

export function TagsManager({
  tags,
  onAdd,
  onRemove,
  readOnly = false,
  className,
}: TagsManagerProps) {
  const [open, setOpen] = React.useState(false)
  const [newTag, setNewTag] = React.useState('')

  const handleAdd = () => {
    if (newTag.trim() && onAdd && !tags.includes(newTag.trim())) {
      onAdd(newTag.trim())
      setNewTag('')
      setOpen(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAdd()
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            {t('Tags')}
            {tags.length > 0 && <Badge variant="secondary">{tags.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Add Tag')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('Add Tag')}</DialogTitle>
                  <DialogDescription>{t('Enter a tag name to add to this entity')}</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder={t('Enter tag name...')}
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={handleKeyPress}
                    autoFocus
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setOpen(false)}>
                      {t('Cancel')}
                    </Button>
                    <Button onClick={handleAdd} disabled={!newTag.trim()}>
                      {t('Add Tag')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                {tag}
                {!readOnly && onRemove && (
                  <button
                    onClick={() => onRemove(tag)}
                    className="ml-1 hover:text-destructive"
                    aria-label={`Remove ${tag}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No tags assigned')}</p>
        )}
      </CardContent>
    </Card>
  )
}
