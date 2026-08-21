/**
 * Event Selector Component
 * Search and select an event with autocomplete
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, Calendar, Search, X } from 'lucide-react'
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
import { useEvents } from '@/hooks/use-events'
import type { Event } from '@/types/models'
import { t } from '@/lib/i18n'

export interface EventSelectorProps {
  value?: string // Event handle
  onChange?: (handle: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  excludeHandles?: string[] // Exclude certain events from selection
}

export function EventSelector({
  value,
  onChange,
  label = t('Select Event'),
  placeholder = t('Search events...'),
  disabled,
  className,
  excludeHandles = [],
}: EventSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Fetch events from API
  const { data: allEvents = [], isLoading } = useEvents()
  const events = allEvents.filter((e) => !excludeHandles.includes(e.handle))

  // Filter events based on search
  const filteredEvents = React.useMemo(() => {
    if (!searchQuery) return events

    const query = searchQuery.toLowerCase()
    return events.filter((event) => {
      const type = event.type?.toLowerCase() || ''
      const grampsId = event.gramps_id.toLowerCase()
      const description = event.description?.toLowerCase() || ''
      return type.includes(query) || grampsId.includes(query) || description.includes(query)
    })
  }, [searchQuery, events])

  // Find selected event
  const selectedEvent = events.find((e) => e.handle === value)

  const handleSelect = (eventHandle: string) => {
    if (value === eventHandle) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(eventHandle)
    }
    setOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.(undefined)
  }

  // Format event date for display
  const formatEventDate = (event: Event): string => {
    if (!event.date?.dateval || event.date.dateval.length === 0) return ''
    const [year, month, day] = event.date.dateval
    if (!year) return ''
    if (!month) return year.toString()
    if (!day) return `${year}-${String(month).padStart(2, '0')}`
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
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
            {selectedEvent ? (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{selectedEvent.type}</span>
                <span className="text-xs text-muted-foreground">
                  ({selectedEvent.gramps_id})
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? t('Loading...') : placeholder}
              </span>
            )}
            <div className="flex items-center gap-1">
              {selectedEvent && !disabled && (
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
                  {t('Loading events...')}
                </div>
              ) : (
                <CommandEmpty>{t('No events found.')}</CommandEmpty>
              )}
              <CommandGroup>
                {filteredEvents.map((event) => (
                  <CommandItem
                    key={event.handle}
                    value={event.handle}
                    onSelect={() => handleSelect(event.handle)}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === event.handle ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div className="flex flex-1 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{t(event.type)}</div>
                          <div className="text-xs text-muted-foreground">
                            {event.gramps_id}
                            {event.description && ` • ${event.description}`}
                          </div>
                        </div>
                      </div>
                      {event.date && (
                        <div className="text-xs text-muted-foreground">
                          {formatEventDate(event)}
                        </div>
                      )}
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
