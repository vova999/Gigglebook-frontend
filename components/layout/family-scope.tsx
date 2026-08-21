'use client'

/**
 * THE family switcher — one control, in the header of every page that
 * renders ONE family (tree, people, map, photos, search, records).
 *
 * Switching here re-renders the page you're looking at — the effect is
 * visible, unlike a global mode carried around unseen. That is why the app
 * bar carries no switcher: family is a property of the page, not of the app
 * (lib/family-scope.ts). Merged pages (Home, feed, lịch giỗ) read every
 * family at once and carry nothing.
 *
 * Two placements, same control, same menu:
 *  · `section` — a line above the page content, "People of · Nhà Nội ▾",
 *    rendered by the main layout for ordinary scoped pages;
 *  · `inline` — just "of · Nhà Nội ▾", for a page that owns its header
 *    (the tree's title row, the map's places panel).
 *
 * Renders nothing with a single family: there is no scope to choose.
 */

import { ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useHouses } from '@/hooks/use-houses'
import { FamilySwitcher } from './family-switcher'
import { t } from '@/lib/i18n'

export function FamilyScopeBar({
  section,
  inline = false,
}: {
  /** The page's section, as its English key (lib/family-scope `sectionLabel`). */
  section?: string
  /** Sit inside a header the page already draws: no margin, the label is just "of". */
  inline?: boolean
}) {
  const { houses, activeId } = useHouses()
  const active = houses.find((h) => h.id === activeId) ?? houses[0]
  if (!active || houses.length < 2) return null

  return (
    <div
      className={
        inline ? 'flex min-w-0 items-center gap-2' : 'mb-4 flex flex-wrap items-center gap-2'
      }
      style={{ fontFamily: 'var(--vf-font-sans)' }}
    >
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
        {/* `section` arrives as its English key, so the whole phrase — label
            and preposition — is translated here in one piece; Vietnamese
            puts "của" where English puts "of". */}
        {inline ? t('of') : t('{section} of', { section: t(section ?? 'This family') })}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('Showing {name}. Choose another family', { name: active.label })}
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1"
            style={{ background: 'var(--paper-50, #f6efe2)', cursor: 'pointer' }}
          >
            <span
              className="max-w-[160px] truncate sm:max-w-[220px]"
              style={{
                fontFamily: 'var(--vf-font-display)',
                fontWeight: 500,
                fontSize: 14,
                color: 'var(--vf-fg-1)',
              }}
            >
              {active.label}
            </span>
            <ChevronDown className="h-3.5 w-3.5 flex-none" style={{ color: 'var(--vf-fg-3)' }} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <FamilySwitcher label={t('Show this page for')} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
