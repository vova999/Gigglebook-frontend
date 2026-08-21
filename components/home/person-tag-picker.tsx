'use client'

/**
 * "Who is this about?" — tag a memory to people in the gia phả. The tag is
 * the anchor: a tagged memory lands on those people's Memory Walls.
 */

import { useMemo, useState } from 'react'
import { useTaggablePeople, type TaggablePerson } from '@/hooks/use-home-data'
import { t } from '@/lib/i18n'

export function PersonTagPicker({
  selected,
  onChange,
  people: peopleOverride,
  label = t('Who is this about?'),
}: {
  selected: TaggablePerson[]
  onChange: (people: TaggablePerson[]) => void
  /** Tag against a specific family's people (composing to another house). */
  people?: TaggablePerson[]
  label?: string
}) {
  const { people: activePeople } = useTaggablePeople()
  const people = peopleOverride ?? activePeople
  const [query, setQuery] = useState('')

  const selectedHandles = new Set(selected.map((p) => p.handle))
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return people
      .filter((p) => !selectedHandles.has(p.handle) && p.name.toLowerCase().includes(q))
      .slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, people, selected])

  const add = (person: TaggablePerson) => {
    onChange([...selected, person])
    setQuery('')
  }
  const remove = (handle: string) => onChange(selected.filter((p) => p.handle !== handle))

  return (
    <div>
      <label
        style={{
          display: 'block',
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 10,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: 'var(--bronze-500)',
          marginBottom: 8,
        }}
      >
        {label}
      </label>

      {selected.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {selected.map((p) => (
            <span
              key={p.handle}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--vf-font-display)',
                fontSize: 14,
                color: 'var(--jade-700)',
                background: 'var(--jade-50)',
                border: '1px solid var(--jade-100)',
                borderRadius: 999,
                padding: '3px 6px 3px 12px',
              }}
            >
              {p.name}
              <button
                type="button"
                onClick={() => remove(p.handle)}
                aria-label={t('Remove {name}', { name: p.name })}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: 'var(--jade-700)',
                  fontSize: 14,
                  lineHeight: 1,
                  padding: '0 2px',
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div style={{ position: 'relative' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('Search the family…')}
          style={{
            width: '100%',
            fontFamily: 'var(--vf-font-sans)',
            fontSize: 14,
            color: 'var(--vf-fg-1)',
            background: 'var(--paper-0)',
            border: '1px solid var(--vf-border)',
            borderRadius: 8,
            padding: '9px 12px',
            outline: 'none',
          }}
        />
        {suggestions.length > 0 ? (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              right: 0,
              zIndex: 20,
              background: 'var(--vf-bg-elevated)',
              border: '1px solid var(--vf-border)',
              borderRadius: 8,
              boxShadow: 'var(--vf-shadow-md)',
              overflow: 'hidden',
            }}
          >
            {suggestions.map((p) => (
              <button
                key={p.handle}
                type="button"
                onClick={() => add(p)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
                  fontFamily: 'var(--vf-font-display)',
                  fontSize: 15,
                  color: 'var(--vf-fg-1)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = 'var(--paper-50)')}
                onMouseOut={(e) => (e.currentTarget.style.background = 'none')}
              >
                {p.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}
