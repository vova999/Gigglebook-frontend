/**
 * Citation Selector Component
 * Search and select a citation with autocomplete
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, Quote, Search, X } from 'lucide-react'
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
import { useCitations } from '@/hooks/use-citations'
import { t } from '@/lib/i18n'

export interface CitationSelectorProps {
  value?: string // Citation handle
  onChange?: (handle: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  excludeHandles?: string[] // Exclude certain citations from selection
  sourceHandle?: string // Filter citations by source
}

export function CitationSelector({
  value,
  onChange,
  label = t('Select Citation'),
  placeholder = t('Search citations...'),
  disabled,
  className,
  excludeHandles = [],
  sourceHandle,
}: CitationSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Fetch citations from API
  const { data: allCitations = [], isLoading } = useCitations()

  // Filter by source if specified and exclude handles
  const citations = allCitations.filter((c) => {
    if (excludeHandles.includes(c.handle)) return false
    if (sourceHandle && c.source_handle !== sourceHandle) return false
    return true
  })

  // Filter citations based on search
  const filteredCitations = React.useMemo(() => {
    if (!searchQuery) return citations

    const query = searchQuery.toLowerCase()
    return citations.filter((citation) => {
      const grampsId = citation.gramps_id.toLowerCase()
      const page = citation.page?.toLowerCase() || ''
      return grampsId.includes(query) || page.includes(query)
    })
  }, [searchQuery, citations])

  // Find selected citation
  const selectedCitation = citations.find((c) => c.handle === value)

  const handleSelect = (citationHandle: string) => {
    if (value === citationHandle) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(citationHandle)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
  }

  // Confidence level labels
  const confidenceLabels: Record<number, string> = {
    0: 'Very Low',
    1: 'Low',
    2: 'Normal',
    3: 'High',
    4: 'Very High',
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
            {selectedCitation ? (
              <div className="flex items-center gap-2">
                <Quote className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">
                  {selectedCitation.gramps_id}
                  {selectedCitation.page && `: ${selectedCitation.page}`}
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? t('Loading...') : placeholder}
              </span>
            )}
            <div className="flex items-center gap-1">
              {selectedCitation && !disabled && (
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
                  {t('Loading citations...')}
                </div>
              ) : (
                <CommandEmpty>{t('No citations found.')}</CommandEmpty>
              )}
              <CommandGroup>
                {filteredCitations.map((citation) => (
                  <CommandItem
                    key={citation.handle}
                    value={citation.handle}
                    onSelect={() => handleSelect(citation.handle)}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === citation.handle ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Quote className="h-4 w-4 text-muted-foreground" />
                        <div className="font-medium">{citation.gramps_id}</div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {citation.page && t('Page: {page}', { page: citation.page })}
                        {citation.confidence !== undefined &&
                          ` • ${t('Confidence: {level}', {
                            level: t(confidenceLabels[citation.confidence] || 'Unknown'),
                          })}`}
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
