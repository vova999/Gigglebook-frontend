'use client'

/**
 * Home header — the greeting and a single warm presence line.
 * Presence is folded in here (no separate "Here today" rail block) so the
 * Living zone reads as one calm opening.
 *
 * The line says "been by", not "here", because that is what the service can
 * actually know: it reads presence off the traces a visit leaves — a memory,
 * a reply, a heart — and there is no heartbeat behind it. Overstating that
 * is how the first line of the page ended up naming four relatives who were
 * not in the family at all.
 */

import { useMyName } from '@/hooks/use-user'
import { usePresence } from '@/hooks/use-social'
import { givenName, vietnameseDaypart } from '@/lib/home/greeting'
import type { PresenceEntry } from '@/types/social'
import { AliveDot } from './primitives'
import { t } from '@/lib/i18n'

function presenceLine(entries: PresenceEntry[]): string {
  const others = entries.filter((e) => !e.profile.isMe)
  if (others.length === 0) return t('Quiet so far — no one else has been by today.')
  const names = others.slice(0, 2).map((e) => e.profile.displayName)
  const rest = others.length - names.length
  if (rest > 0) {
    // English needs the singular; Vietnamese does not, and translates both
    // to the same sentence.
    return rest === 1
      ? t('{names} & 1 other have been by today.', { names: names.join(', ') })
      : t('{names} & {n} others have been by today.', { names: names.join(', '), n: rest })
  }
  if (names.length === 1) return t('{name} has been by today.', { name: names[0] })
  return t('{first} and {second} have been by today.', { first: names[0], second: names[1] })
}

export function HomeHeader() {
  const name = useMyName()
  const presence = usePresence()

  return (
    <header>
      {/* No name yet (or only a machine id behind it) — greet without one
          rather than saying "Chào buổi sáng, You." */}
      <h1 className="vf-greeting">
        {t('Chào buổi')} {vietnameseDaypart()}
        {name ? (
          <>
            ,{' '}
            <em style={{ fontStyle: 'italic', color: 'var(--jade-700)' }}>{givenName(name)}</em>
          </>
        ) : null}
        .
      </h1>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 4,
          fontFamily: 'var(--vf-font-display)',
          fontStyle: 'italic',
          fontSize: 16,
          color: 'var(--vf-fg-3)',
        }}
      >
        <AliveDot size={5} />
        <span>{presence.data ? presenceLine(presence.data) : '…'}</span>
      </div>
    </header>
  )
}
