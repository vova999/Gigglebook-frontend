'use client'

/**
 * The family chip — the always-visible answer to "which family am I in?".
 *
 * Tree, map, photos and people are all scoped to the ACTIVE family, so that
 * context must never be hidden in a submenu. The chip names it, and one
 * click switches: same feature, other family (stay-in-place landing).
 */

import { ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useHouses } from '@/hooks/use-houses'
import { FamilySwitcher } from './family-switcher'

export function FamilyChip() {
  const { houses, activeId } = useHouses()
  const active = houses.find((h) => h.id === activeId) ?? houses[0]
  if (!active) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Active family: ${active.label}. Switch family`}
          className="flex items-center gap-1.5"
          style={{
            border: '1px solid var(--vf-border)',
            borderRadius: 999,
            padding: '5px 12px',
            background: 'var(--paper-50)',
            cursor: 'pointer',
            minWidth: 0,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: 'var(--jade-500, #2a7)',
              flex: '0 0 auto',
            }}
          />
          <span
            className="max-w-[110px] truncate sm:max-w-[180px]"
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 13.5,
              color: 'var(--vf-fg-1)',
            }}
          >
            {active.label}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 flex-none"
            style={{ color: 'var(--vf-fg-3)' }}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <FamilySwitcher />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
