'use client'

/**
 * A member's name as a doorway. Claimed authors link to their person page;
 * a name from another of your families switches into that house first,
 * exactly as a person anchor does; an unclaimed name stays plain text.
 */

import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import { useCrossHouseNav, useHouses } from '@/hooks/use-houses'

export function PersonNameLink({
  handle,
  houseId,
  style,
  children,
}: {
  /** Gramps person handle — absent while this member is unclaimed. */
  handle?: string
  /** The house whose tree holds this person (merged stream). */
  houseId?: string
  style?: CSSProperties
  children: ReactNode
}) {
  const { activeId } = useHouses()
  const crossNav = useCrossHouseNav()

  if (!handle) {
    return <span style={style}>{children}</span>
  }

  const foreign = Boolean(houseId) && houseId !== activeId
  if (foreign) {
    return (
      <button
        type="button"
        onClick={() => crossNav(houseId!, `/people/${handle}`)}
        style={{
          padding: 0,
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          font: 'inherit',
          textAlign: 'left',
          ...style,
        }}
      >
        {children}
      </button>
    )
  }

  return (
    <Link href={`/people/${handle}`} style={{ color: 'inherit', textDecoration: 'none', ...style }}>
      {children}
    </Link>
  )
}
