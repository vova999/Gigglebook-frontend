'use client'

/**
 * The family selector where it actually means something: at the top of a
 * page that renders ONE family (tree, people, map, photos).
 *
 * Switching here re-renders the page you're looking at — the effect is
 * visible, unlike a global mode you carry around unseen. On merged pages
 * (Home, feed, lịch giỗ) this component is deliberately absent; they show
 * `AllFamiliesNote` instead, which is honest about spanning everything.
 *
 * Search is a scoped page, so it carries this bar: switching re-runs the
 * same query (it lives in `?q=`) against the family you picked.
 */

import { Check, ChevronDown, Users } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Link from 'next/link'
import { useHouses } from '@/hooks/use-houses'

/**
 * "Family tree · Nhà Nội ▾" — the scope of everything below it.
 * Renders nothing when there is only one family (no scope to choose).
 */
export function FamilyScopeBar({ section }: { section: string }) {
  const { houses, activeId, switchHouse } = useHouses()
  const active = houses.find((h) => h.id === activeId) ?? houses[0]
  if (!active || houses.length < 2) return null

  return (
    <div
      className="mb-4 flex flex-wrap items-center gap-2"
      style={{ fontFamily: 'var(--vf-font-sans)' }}
    >
      <span
        style={{
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 10,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: 'var(--vf-fg-4, #8A7A5A)',
        }}
      >
        {section} of
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Showing ${active.label}. Choose another family`}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1"
            style={{ background: 'var(--paper-50, #f6efe2)', cursor: 'pointer' }}
          >
            <span
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontWeight: 500,
                fontSize: 14,
                color: 'var(--vf-fg-1)',
              }}
            >
              {active.label}
            </span>
            <ChevronDown className="h-3.5 w-3.5" style={{ color: 'var(--vf-fg-3)' }} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Show this page for
          </DropdownMenuLabel>
          {houses.map((house) => (
            <DropdownMenuItem
              key={house.id}
              onClick={() => switchHouse(house.id)}
              className="flex items-center justify-between gap-2"
            >
              <span className="truncate">{house.label}</span>
              {house.id === active.id ? (
                <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--jade-600, #2a7)' }} />
              ) : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={`/family/${active.id}`}>
              <Users className="mr-2 h-4 w-4" />
              {active.label}&apos;s page
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/**
 * "· All your families" — shown on merged pages so the absence of a
 * selector reads as intentional rather than missing.
 */
export function AllFamiliesNote() {
  const { houses } = useHouses()
  if (houses.length < 2) return null
  return (
    <span
      style={{
        fontFamily: 'var(--vf-font-mono)',
        fontSize: 10,
        letterSpacing: '0.16em',
        textTransform: 'uppercase',
        color: 'var(--vf-fg-4, #8A7A5A)',
        whiteSpace: 'nowrap',
      }}
    >
      · all your families
    </span>
  )
}
