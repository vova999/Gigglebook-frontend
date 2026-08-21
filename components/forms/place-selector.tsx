/**
 * Place Selector Component
 * Search and select a place with autocomplete
 */

'use client'

import * as React from 'react'
import { Check, ChevronsUpDown, MapPin, Search, X } from 'lucide-react'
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
import { usePlaces } from '@/hooks/use-places'
import { placeLabel, placeType } from '@/lib/api/places'
import { t } from '@/lib/i18n'

export interface PlaceSelectorProps {
  value?: string // Place handle
  onChange?: (handle: string | undefined) => void
  label?: string
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function PlaceSelector({
  value,
  onChange,
  label = t('Select Place'),
  placeholder = t('Search places...'),
  disabled,
  className,
}: PlaceSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  // Use real API call
  const { data: places = [], isLoading } = usePlaces()

  // Filter places based on search
  const filteredPlaces = React.useMemo(() => {
    if (!searchQuery) return places

    const query = searchQuery.toLowerCase()
    return places.filter((place) => {
      const name = placeLabel(place).toLowerCase()
      const grampsId = place.gramps_id.toLowerCase()
      const code = place.code?.toLowerCase() || ''
      return name.includes(query) || grampsId.includes(query) || code.includes(query)
    })
  }, [searchQuery, places])

  // Find selected place
  const selectedPlace = places.find((p) => p.handle === value)

  const handleSelect = (placeHandle: string) => {
    if (value === placeHandle) {
      onChange?.(undefined) // Deselect
    } else {
      onChange?.(placeHandle)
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
            {selectedPlace ? (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{placeLabel(selectedPlace)}</span>
                {selectedPlace.code && (
                  <span className="text-xs text-muted-foreground">({selectedPlace.code})</span>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground">
                {isLoading ? t('Loading...') : placeholder}
              </span>
            )}
            <div className="flex items-center gap-1">
              {selectedPlace && !disabled && (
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
              <CommandEmpty>{t('No places found.')}</CommandEmpty>
              <CommandGroup>
                {filteredPlaces.map((place) => (
                  <CommandItem
                    key={place.handle}
                    value={place.handle}
                    onSelect={() => handleSelect(place.handle)}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === place.handle ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <div className="flex flex-1 items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{placeLabel(place)}</div>
                          <div className="text-xs text-muted-foreground">
                            {place.gramps_id}
                            {place.code && ` • ${place.code}`}
                            {placeType(place) && ` • ${placeType(place)}`}
                          </div>
                        </div>
                      </div>
                      {place.lat && place.long && (
                        <div className="text-xs text-muted-foreground">
                          {parseFloat(place.lat).toFixed(2)}, {parseFloat(place.long).toFixed(2)}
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
