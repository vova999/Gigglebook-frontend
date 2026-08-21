/**
 * URLs Manager Component
 * Manage URLs/links on any entity
 */

'use client'

import * as React from 'react'
import { Plus, Link as LinkIcon, X, Edit, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { t } from '@/lib/i18n'

export interface URL {
  href: string
  desc?: string
  type?: string
}

export interface URLsManagerProps {
  urls: URL[]
  onAdd?: (url: URL) => void
  onRemove?: (index: number) => void
  onUpdate?: (index: number, url: URL) => void
  readOnly?: boolean
  className?: string
}

export function URLsManager({
  urls,
  onAdd,
  onRemove,
  onUpdate,
  readOnly = false,
  className,
}: URLsManagerProps) {
  const [open, setOpen] = React.useState(false)
  const [editIndex, setEditIndex] = React.useState<number | null>(null)
  const [urlHref, setUrlHref] = React.useState('')
  const [urlDesc, setUrlDesc] = React.useState('')
  const [urlType, setUrlType] = React.useState('')

  const handleAdd = () => {
    if (urlHref.trim() && onAdd) {
      onAdd({
        href: urlHref.trim(),
        desc: urlDesc.trim() || undefined,
        type: urlType.trim() || undefined,
      })
      setUrlHref('')
      setUrlDesc('')
      setUrlType('')
      setOpen(false)
    }
  }

  const handleEdit = (index: number) => {
    const url = urls[index]
    setEditIndex(index)
    setUrlHref(url.href)
    setUrlDesc(url.desc || '')
    setUrlType(url.type || '')
    setOpen(true)
  }

  const handleUpdate = () => {
    if (editIndex !== null && urlHref.trim() && onUpdate) {
      onUpdate(editIndex, {
        href: urlHref.trim(),
        desc: urlDesc.trim() || undefined,
        type: urlType.trim() || undefined,
      })
      setEditIndex(null)
      setUrlHref('')
      setUrlDesc('')
      setUrlType('')
      setOpen(false)
    }
  }

  const handleCancel = () => {
    setEditIndex(null)
    setUrlHref('')
    setUrlDesc('')
    setUrlType('')
    setOpen(false)
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <LinkIcon className="h-5 w-5" />
            {t('URLs')}
            {urls.length > 0 && <Badge variant="secondary">{urls.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Add URL')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editIndex !== null ? t('Edit URL') : t('Add URL')}</DialogTitle>
                  <DialogDescription>
                    {editIndex !== null
                      ? t('Update the URL details')
                      : t('Add a link to an external resource')}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="url-href">
                      URL <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="url-href"
                      type="url"
                      placeholder="https://example.com"
                      value={urlHref}
                      onChange={(e) => setUrlHref(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="url-desc">{t('Description')}</Label>
                    <Input
                      id="url-desc"
                      placeholder={t('Describe this link...')}
                      value={urlDesc}
                      onChange={(e) => setUrlDesc(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="url-type">{t('Type')}</Label>
                    <Input
                      id="url-type"
                      placeholder={t('e.g., Website, Wikipedia, Archive')}
                      value={urlType}
                      onChange={(e) => setUrlType(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={handleCancel}>
                      {t('Cancel')}
                    </Button>
                    <Button
                      onClick={editIndex !== null ? handleUpdate : handleAdd}
                      disabled={!urlHref.trim()}
                    >
                      {editIndex !== null ? t('Update') : t('Add')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {urls.length > 0 ? (
          <div className="space-y-2">
            {urls.map((url, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex flex-1 items-start gap-3">
                  <LinkIcon className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <a
                      href={url.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      {url.desc || url.href}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {url.desc && (
                      <p className="mt-1 text-xs text-muted-foreground">{url.href}</p>
                    )}
                    {url.type && (
                      <Badge variant="outline" className="mt-1 text-xs">
                        {url.type}
                      </Badge>
                    )}
                  </div>
                </div>
                {!readOnly && (
                  <div className="flex gap-1">
                    {onUpdate && (
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(index)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {onRemove && (
                      <Button variant="ghost" size="sm" onClick={() => onRemove(index)}>
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No URLs defined')}</p>
        )}
      </CardContent>
    </Card>
  )
}
