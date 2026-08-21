/**
 * Source Selector Component
 * Search and select a source with autocomplete
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, FileText, Search, X } from 'lucide-react'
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
import { useSources } from '@/hooks/use-sources'
import { t } from '@/lib/i18n'

export interface SourceSelectorProps {
  value?: string // Source handle
  onChange?: (handle: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  excludeHandles?: string[] // Exclude certain sources from selection
}

export function SourceSelector({
  value,
  onChange,
  label = t('Select Source'),
  placeholder = t('Search sources...'),
  disabled,
  className,
  excludeHandles = [],
}: SourceSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Fetch sources from API
  const { data: allSources = [], isLoading } = useSources()
  const sources = allSources.filter((s) => !excludeHandles.includes(s.handle))

  // Filter sources based on search
  const filteredSources = React.useMemo(() => {
    if (!searchQuery) return sources

    const query = searchQuery.toLowerCase()
    return sources.filter((source) => {
      const title = source.title?.toLowerCase() || ''
      const grampsId = source.gramps_id.toLowerCase()
      const author = source.author?.toLowerCase() || ''
      return title.includes(query) || grampsId.includes(query) || author.includes(query)
    })
  }, [searchQuery, sources])

  // Find selected source
  const selectedSource = sources.find((s) => s.handle === value)

  const handleSelect = (sourceHandle: string) => {
    if (value === sourceHandle) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(sourceHandle)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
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
            {selectedSource ? (
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{selectedSource.title}</span>
                <span className="text-xs text-muted-foreground">
                  ({selectedSource.gramps_id})
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? t('Loading...') : placeholder}
              </span>
            )}
            <div className="flex items-center gap-1">
              {selectedSource && !disabled && (
                <X
                  className="h-4 w-4 shrink-0 opacity-50 hover:opacity-100"
                  onClick={handleClear}
                />
              )}
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command shouldFilter={false}>
            <div className="flex items-center border-b px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
              <Input
                placeholder={placeholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-0 focus-visible:ring-0"
              />
            </div>
            <CommandList>
              {isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  {t('Loading sources...')}
                </div>
              ) : (
                <CommandEmpty>{t('No sources found.')}</CommandEmpty>
              )}
              <CommandGroup>
                {filteredSources.map((source) => (
                  <CommandItem
                    key={source.handle}
                    value={source.handle}
                    onSelect={() => handleSelect(source.handle)}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === source.handle ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div className="font-medium">{source.title}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {source.gramps_id}
                        {source.author && ` • ${source.author}`}
                        {source.pubinfo && ` • ${source.pubinfo}`}
                      </div>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
