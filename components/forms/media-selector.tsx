/**
 * Media Selector Component
 * Search and select media objects with preview
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, Image as ImageIcon, Search, X, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useMedia } from '@/hooks/use-media'
import { mediaApi, isMediaImage, getMediaTypeIcon } from '@/lib/api/media'
import { t } from '@/lib/i18n'

export interface MediaSelectorProps {
  value?: string // Media handle
  onChange?: (handle: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  excludeHandles?: string[] // Exclude certain media from selection
  showUpload?: boolean // Show upload button
  onUploadClick?: () => void // Callback when upload button is clicked
}

export function MediaSelector({
  value,
  onChange,
  label = t('Select Media'),
  placeholder = t('Search media...'),
  disabled,
  className,
  excludeHandles = [],
  showUpload = false,
  onUploadClick,
}: MediaSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Fetch media from API
  const { data: allMedia = [], isLoading } = useMedia()
  const media = allMedia.filter((m) => !excludeHandles.includes(m.handle))

  // Filter media based on search
  const filteredMedia = React.useMemo(() => {
    if (!searchQuery) return media

    const query = searchQuery.toLowerCase()
    return media.filter((item) => {
      const desc = item.desc?.toLowerCase() || ''
      const grampsId = item.gramps_id.toLowerCase()
      const path = item.path?.toLowerCase() || ''
      return desc.includes(query) || grampsId.includes(query) || path.includes(query)
    })
  }, [searchQuery, media])

  // Find selected media
  const selectedMedia = media.find((m) => m.handle === value)

  const handleSelect = (mediaHandle: string) => {
    if (value === mediaHandle) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(mediaHandle)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
  }

  const handleUpload = (e: React.MouseEvent) => {
    e.stopPropagation()
    onUploadClick?.()
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && <Label>{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled || isLoading}
            className="w-full justify-between"
          >
            {selectedMedia ? (
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">
                  {selectedMedia.desc || selectedMedia.path || selectedMedia.gramps_id}
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? t('Loading...') : placeholder}
              </span>
            )}
            <div className="flex items-center gap-1">
              {selectedMedia && !disabled && (
                <X
                  className="h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={handleClear}
                />
              )}
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[500px] p-0" align="start">
          <Command shouldFilter={false}>
            <div className="flex items-center gap-2 border-b px-3">
              <Search className="h-4 w-4 shrink-0 opacity-50" />
              <Input
                placeholder={placeholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 border-0 focus-visible:ring-0"
              />
              {showUpload && onUploadClick && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleUpload}
                  className="h-8 shrink-0"
                >
                  <Upload className="mr-1 h-3 w-3" />
                  {t('Upload')}
                </Button>
              )}
            </div>
            <CommandList>
              {isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  {t('Loading media...')}
                </div>
              ) : (
                <CommandEmpty>{t('No media found.')}</CommandEmpty>
              )}
              <CommandGroup>
                {filteredMedia.map((item) => {
                  const isImage = isMediaImage(item)
                  const thumbnailUrl = isImage
                    ? mediaApi.getMediaThumbnailUrl(item.handle, 80)
                    : null

                  return (
                    <CommandItem
                      key={item.handle}
                      value={item.handle}
                      onSelect={() => handleSelect(item.handle)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value === item.handle ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <div className="flex flex-1 items-center gap-3">
                        {thumbnailUrl ? (
                          <img
                            src={thumbnailUrl}
                            alt={item.desc || t('Media thumbnail')}
                            className="h-12 w-12 rounded object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded bg-muted">
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="font-medium">
                            {item.desc || item.path || item.gramps_id}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {item.gramps_id}
                            {item.mime && ` • ${item.mime}`}
                          </div>
                        </div>
                      </div>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
