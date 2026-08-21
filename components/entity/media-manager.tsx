/**
 * Media Manager Component
 * Attach and manage media on any entity
 */

'use client'

import * as React from 'react'
import Link from 'next/link'
import { Plus, Image as ImageIcon, X, ExternalLink } from 'lucide-react'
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
import { MediaSelector } from '@/components/forms/media-selector'
import { useMediaObject } from '@/hooks/use-media'
import { mediaApi, isMediaImage } from '@/lib/api/media'
import { t } from '@/lib/i18n'

export interface MediaManagerProps {
  media: string[] // Array of media handles
  onAdd?: (mediaHandle: string) => void
  onRemove?: (mediaHandle: string) => void
  readOnly?: boolean
  className?: string
}

// Component to display a single media item
function MediaItem({
  handle,
  onRemove,
  readOnly,
}: {
  handle: string
  onRemove?: () => void
  readOnly?: boolean
}) {
  const { data: mediaItem } = useMediaObject(handle)

  if (!mediaItem) {
    return (
      <div className="flex items-center justify-between rounded-lg border p-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{t('Loading...')}</span>
        </div>
      </div>
    )
  }

  const isImage = isMediaImage(mediaItem)
  const thumbnailUrl = isImage ? mediaApi.getMediaThumbnailUrl(mediaItem.handle, 120) : null

  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="flex flex-1 items-center gap-3">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={mediaItem.desc || t('Media')}
            className="h-16 w-16 rounded object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded bg-muted">
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/media/${mediaItem.handle}`}
              className="text-sm font-medium hover:underline"
            >
              {mediaItem.desc || mediaItem.path || mediaItem.gramps_id}
            </Link>
            <ExternalLink className="h-3 w-3" />
          </div>
          <p className="text-xs text-muted-foreground">{mediaItem.gramps_id}</p>
          {mediaItem.mime && (
            <Badge variant="secondary" className="mt-1 text-xs">
              {mediaItem.mime}
            </Badge>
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

export function MediaManager({
  media,
  onAdd,
  onRemove,
  readOnly = false,
  className,
}: MediaManagerProps) {
  const [open, setOpen] = React.useState(false)
  const [selectedMedia, setSelectedMedia] = React.useState<string>()

  const handleAdd = () => {
    if (selectedMedia && onAdd) {
      onAdd(selectedMedia)
      setSelectedMedia(undefined)
      setOpen(false)
    }
  }

  const handleUpload = () => {
    // Navigate to media upload page
    window.location.href = '/media/new'
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            {t('Media')}
            {media.length > 0 && <Badge variant="secondary">{media.length}</Badge>}
          </CardTitle>
          {!readOnly && onAdd && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('Add Media')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('Add Media')}</DialogTitle>
                  <DialogDescription>
                    {t('Select a media item to attach to this entity')}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <MediaSelector
                    value={selectedMedia}
                    onChange={setSelectedMedia}
                    excludeHandles={media}
                    showUpload
                    onUploadClick={handleUpload}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setOpen(false)}>
                      {t('Cancel')}
                    </Button>
                    <Button onClick={handleAdd} disabled={!selectedMedia}>
                      {t('Add Media')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {media.length > 0 ? (
          <div className="space-y-2">
            {media.map((mediaHandle) => (
              <MediaItem
                key={mediaHandle}
                handle={mediaHandle}
                onRemove={onRemove && !readOnly ? () => onRemove(mediaHandle) : undefined}
                readOnly={readOnly}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('No media attached')}</p>
        )}
      </CardContent>
    </Card>
  )
}
