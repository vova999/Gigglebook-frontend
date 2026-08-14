'use client'

/**
 * "Your families" — the house switcher section of the avatar menu.
 *
 * One person, several houses (nhà nội, nhà ngoại, the spouse's sides).
 * Switching is a hard context switch into that family's space. Badges on
 * non-active houses are unread counts fetched with that house's own token —
 * metadata only; content never crosses the boundary.
 */

import { Check, Newspaper, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { useHouses, useHouseUnread } from '@/hooks/use-houses'
import type { HouseSession } from '@/lib/auth/sessions'

function HouseRow({
  house,
  active,
  onSwitch,
}: {
  house: HouseSession
  active: boolean
  onSwitch: (id: string) => void
}) {
  const unread = useHouseUnread(house, !active).data ?? 0
  const router = useRouter()

  return (
    <DropdownMenuItem
      onClick={() => onSwitch(house.id)}
      className="flex items-center justify-between gap-2"
    >
      <span className="min-w-0 truncate text-sm">{house.label}</span>
      <span className="flex shrink-0 items-center gap-1.5">
        {active ? (
          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--jade-600, #2a7)' }} />
        ) : unread > 0 ? (
          <span
            style={{
              fontFamily: 'var(--vf-font-mono)',
              fontSize: 10,
              lineHeight: 1,
              padding: '3px 6px',
              borderRadius: 999,
              background: 'var(--lacquer-500, #b33)',
              color: '#fff',
            }}
          >
            {unread}
          </span>
        ) : null}
        {/* The family's own page — visiting doesn't switch the context. */}
        <button
          type="button"
          aria-label={`Open ${house.label}'s page`}
          title="Family page"
          onClick={(e) => {
            e.stopPropagation()
            router.push(`/family/${house.id}`)
          }}
          className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <Newspaper className="h-3.5 w-3.5" />
        </button>
      </span>
    </DropdownMenuItem>
  )
}

export function FamilySwitcher() {
  const { houses, activeId, switchHouse } = useHouses()

  return (
    <>
      <DropdownMenuLabel
        className="font-normal text-[10px] uppercase tracking-widest text-muted-foreground"
      >
        Your families
      </DropdownMenuLabel>
      {houses.map((house) => (
        <HouseRow
          key={house.id}
          house={house}
          active={house.id === activeId}
          onSwitch={switchHouse}
        />
      ))}
      <DropdownMenuItem asChild>
        {/* The account home: restore a family, paste an invite, or found one. */}
        <Link href="/login">
          <Plus className="mr-2 h-4 w-4" />
          Add a family…
        </Link>
      </DropdownMenuItem>
    </>
  )
}
