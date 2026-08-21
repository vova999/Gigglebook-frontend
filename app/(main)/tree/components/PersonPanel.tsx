'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { X, ChevronLeft, ChevronRight, User, Edit3, Crown, ExternalLink } from 'lucide-react'
import { getPersonData } from '@/lib/api/tree'
import { lunarEcho } from '@/lib/dates/lunar'
import { formatDateLike } from '@/lib/home/gramps-dates'
import {
  getPersonName,
  getBirthDate,
  getDeathDate,
  getPersonImageUrl,
} from '@/components/charts/utils/tree-builder'
import type { PersonNode } from '@/components/charts/base/types'
import { usePeople } from '@/hooks/use-people'
import { t } from '@/lib/i18n'

interface PersonPanelProps {
  grampsId: string
  isRoot: boolean
  onClose: () => void
  onSetRoot: (grampsId: string) => void
  onSelectPerson: (grampsId: string) => void
}

interface FamilyMember {
  grampsId?: string
  name: string
  role: string
  /** Their portrait, when the people list carried one. */
  portrait?: string
}

const fam = (v: any, ...keys: string[]) => keys.map((k) => v?.[k]).find(Boolean) ?? null

export function PersonPanel({ grampsId, isRoot, onClose, onSetRoot, onSelectPerson }: PersonPanelProps) {
  const [open, setOpen] = useState(true)
  const [person, setPerson] = useState<PersonNode | null>(null)
  const [loading, setLoading] = useState(true)

  // All people, used purely to resolve relative handles → names. A page size
  // here would leave relatives outside it showing as raw handles.
  const { data: allPeople = [] } = usePeople()

  useEffect(() => {
    setOpen(true)
    let cancelled = false
    setLoading(true)
    getPersonData(grampsId, 'en')
      .then((p) => {
        if (!cancelled) setPerson(p)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [grampsId])

  // handle → { name, gramps_id, portrait } lookup
  const entry = (p: any) => ({
    name: getPersonName(p as PersonNode),
    gramps_id: p.gramps_id,
    portrait: getPersonImageUrl(p as PersonNode, 60),
  })
  const byHandle = new Map<string, ReturnType<typeof entry>>()
  for (const p of allPeople as any[]) {
    if (p?.handle) byHandle.set(p.handle, entry(p))
  }
  const resolve = (
    ref: string | null
  ): { name: string; gramps_id?: string; portrait?: string } | null => {
    if (!ref) return null
    const hit = byHandle.get(ref)
    if (hit) return hit
    const byGid = (allPeople as any[]).find((p) => p?.gramps_id === ref)
    if (byGid) return entry(byGid)
    return { name: ref }
  }

  const name = person ? getPersonName(person) : ''
  const display = name.split(', ').reverse().join(' ').trim()
  const birth = person ? getBirthDate(person) : undefined
  const death = person ? getDeathDate(person) : undefined
  const alive = !death
  const portrait = person ? getPersonImageUrl(person, 240) : undefined
  const genderLabel =
    person?.gender === 1 ? t('Male') : person?.gender === 0 ? t('Female') : t('Unknown')

  // Immediate family
  const parents: FamilyMember[] = []
  const partners: FamilyMember[] = []
  const children: FamilyMember[] = []
  if (person) {
    const ppf = person.extended?.primary_parent_family as any
    if (ppf) {
      const f = resolve(fam(ppf, 'father', 'father_handle'))
      const m = resolve(fam(ppf, 'mother', 'mother_handle'))
      if (f) parents.push({ name: f.name, grampsId: f.gramps_id, role: 'Father', portrait: f.portrait })
      if (m) parents.push({ name: m.name, grampsId: m.gramps_id, role: 'Mother', portrait: m.portrait })
    }
    for (const family of (person.extended?.families as any[]) || []) {
      const father = fam(family, 'father', 'father_handle')
      const mother = fam(family, 'mother', 'mother_handle')
      const partnerRef = [father, mother].filter(Boolean).find((r) => byHandle.get(r)?.gramps_id !== grampsId && r !== grampsId)
      const partner = resolve(partnerRef ?? null)
      if (partner && partner.gramps_id !== grampsId) partners.push({ name: partner.name, grampsId: partner.gramps_id, role: 'Partner', portrait: partner.portrait })
      const kids = (family.children || family.child_ref_list || []) as any[]
      for (const k of kids) {
        const ref = typeof k === 'string' ? k : k?.ref || k?.handle
        const c = resolve(ref)
        if (c) children.push({ name: c.name, grampsId: c.gramps_id, role: 'Child', portrait: c.portrait })
      }
    }
  }

  const sepia = alive ? 0.05 : 0.45

  return (
    <aside
      style={{
        position: 'absolute',
        left: open ? 0 : -380,
        top: 0,
        bottom: 0,
        width: 380,
        background: 'var(--vf-bg-elevated)',
        borderRight: '1px solid var(--vf-border)',
        boxShadow: 'var(--vf-shadow-lg)',
        transition: 'left 280ms var(--vf-ease)',
        overflowY: 'auto',
        zIndex: 30,
      }}
    >
      {/* collapse handle */}
      <button
        onClick={() => setOpen((o) => !o)}
        title={open ? t('Collapse') : t('Expand')}
        style={{
          position: 'absolute',
          right: -32,
          top: 20,
          width: 32,
          height: 48,
          background: 'var(--vf-bg-elevated)',
          border: '1px solid var(--vf-border)',
          borderLeft: 'none',
          borderRadius: '0 8px 8px 0',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--vf-fg-3)',
          boxShadow: 'var(--vf-shadow-sm)',
        }}
      >
        {open ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      {/* close */}
      <button
        onClick={onClose}
        title={t('Close')}
        style={{
          position: 'absolute',
          right: 16,
          top: 16,
          width: 30,
          height: 30,
          border: '1px solid var(--vf-border)',
          background: 'var(--vf-bg)',
          borderRadius: 8,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--vf-fg-3)',
        }}
      >
        <X size={15} />
      </button>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--bronze-500)', fontFamily: 'var(--vf-font-mono)', fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
          {t('Loading…')}
        </div>
      ) : !person ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--lacquer-600)' }}>{t('Person not found.')}</div>
      ) : (
        <div>
          {/* Header */}
          <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--vf-border)' }}>
            <div style={{ position: 'relative', width: 104, height: 104, margin: '0 auto 16px' }}>
              {/* Their photo when they have one. The sepia wash belongs to
                  the placeholder silhouette, not to a real photograph — and
                  the green dot below already marks who is living. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- authenticated API thumbnail */}
              <img
                src={portrait ?? '/vietfam/placeholder-portrait.svg'}
                alt=""
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  filter: portrait ? undefined : `sepia(${sepia}) saturate(0.9)`,
                  border: '3px solid var(--paper-50)',
                }}
              />
              {alive && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 6,
                    right: 6,
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: 'var(--jade-500)',
                    border: '2px solid #fff',
                    boxShadow: '0 0 0 2px rgba(60,107,83,0.18)',
                  }}
                />
              )}
            </div>

            <h2 style={{ fontFamily: 'var(--vf-font-display)', fontWeight: 500, fontSize: 27, color: 'var(--vf-fg-1)', textAlign: 'center', margin: '0 0 6px', lineHeight: 1.15 }}>
              {display || t('(Unknown)')}
            </h2>
            <div style={{ textAlign: 'center', fontFamily: 'var(--vf-font-mono)', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--bronze-500)', marginBottom: 14 }}>
              {person.gramps_id} · {genderLabel}
              {isRoot && t(' · Root')}
            </div>

            <div style={{ fontSize: 13.5, color: 'var(--vf-fg-2)', lineHeight: 1.7, marginBottom: 16, textAlign: 'center' }}>
              {birth && (
                <div>
                  <span style={{ color: 'var(--vf-fg-4)' }}>★ </span>
                  {formatDateLike(birth) || birth}
                  {lunarEcho(birth) && (
                    <span style={{ color: 'var(--vf-fg-4)' }}> · {lunarEcho(birth)}</span>
                  )}
                </div>
              )}
              {death && (
                <div>
                  <span style={{ color: 'var(--vf-fg-4)' }}>† </span>
                  {formatDateLike(death) || death}
                  {lunarEcho(death) && (
                    <span style={{ color: 'var(--vf-fg-4)' }}> · {lunarEcho(death)}</span>
                  )}
                </div>
              )}
              {!birth && !death && <div style={{ fontStyle: 'italic', color: 'var(--vf-fg-4)' }}>{t('No dates recorded')}</div>}
            </div>

            {/* Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {/* Person routes are keyed by HANDLE. The tree works in Gramps
                  IDs, and linking one where the other belongs is what made
                  Profile and Edit land on "Person not found". */}
              <Link href={`/people/${person.handle ?? person.gramps_id}`} className="vf-btn vf-btn-secondary" style={{ fontSize: 12, justifyContent: 'center', padding: '9px 6px' }}>
                <User size={14} /> {t('Profile')}
              </Link>
              <Link href={`/people/${person.handle ?? person.gramps_id}/edit`} className="vf-btn vf-btn-secondary" style={{ fontSize: 12, justifyContent: 'center', padding: '9px 6px' }}>
                <Edit3 size={14} /> {t('Edit')}
              </Link>
              <button
                className="vf-btn vf-btn-primary"
                disabled={isRoot}
                onClick={() => onSetRoot(person.gramps_id)}
                style={{ fontSize: 12, justifyContent: 'center', gridColumn: '1 / -1', opacity: isRoot ? 0.5 : 1, cursor: isRoot ? 'default' : 'pointer' }}
              >
                <Crown size={14} /> {isRoot ? t('This is the root person') : t('Set as root person')}
              </button>
            </div>
          </div>

          {/* Facts */}
          <PanelSection title={t('Facts')} count={[birth, death].filter(Boolean).length}>
            {birth && (
              <Fact year={birth} label={t('Birth')} detail={t('Born {date}', { date: birth })} />
            )}
            {death && (
              <Fact year={death} label={t('Death')} detail={t('Died {date}', { date: death })} />
            )}
            {!birth && !death && <Empty>{t('No facts recorded yet.')}</Empty>}
          </PanelSection>

          {/* Immediate family */}
          <PanelSection title={t('Immediate Family')} count={parents.length + partners.length + children.length}>
            {[...parents, ...partners, ...children].length === 0 ? (
              <Empty>{t('No relatives in the record.')}</Empty>
            ) : (
              [...parents, ...partners, ...children].map((m, i) => (
                <button
                  key={`${m.role}-${i}`}
                  onClick={() => m.grampsId && onSelectPerson(m.grampsId)}
                  disabled={!m.grampsId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '9px 0',
                    width: '100%',
                    border: 'none',
                    background: 'transparent',
                    borderTop: i > 0 ? '1px dotted var(--vf-border)' : 'none',
                    cursor: m.grampsId ? 'pointer' : 'default',
                    textAlign: 'left',
                  }}
                >
                  {/* A relative's own face where the tree has one; the bronze
                      disc is the fallback, not the default. */}
                  {m.portrait ? (
                    /* eslint-disable-next-line @next/next/no-img-element -- authenticated API thumbnail */
                    <img
                      src={m.portrait}
                      alt=""
                      style={{ width: 30, height: 30, borderRadius: '50%', flex: '0 0 auto', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ width: 30, height: 30, borderRadius: '50%', flex: '0 0 auto', background: 'linear-gradient(135deg, #d6a36b, #8a4a2a)' }} />
                  )}
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontFamily: 'var(--vf-font-display)', fontWeight: 500, fontSize: 15, color: 'var(--vf-fg-1)', lineHeight: 1.2 }}>
                      {m.name.split(', ').reverse().join(' ')}
                    </span>
                    <span style={{ fontFamily: 'var(--vf-font-mono)', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--bronze-500)' }}>{m.role}</span>
                  </span>
                  {m.grampsId && <ExternalLink size={13} style={{ color: 'var(--vf-fg-4)' }} />}
                </button>
              ))
            )}
          </PanelSection>
        </div>
      )}
    </aside>
  )
}

function PanelSection({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--vf-border)' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, marginBottom: open ? 12 : 0 }}
      >
        <span style={{ fontFamily: 'var(--vf-font-sans)', fontWeight: 600, fontSize: 14, color: 'var(--vf-fg-1)' }}>
          {title}
          {count !== undefined && <span style={{ fontWeight: 400, color: 'var(--vf-fg-3)' }}> ({count})</span>}
        </span>
        <span style={{ fontSize: 11, color: 'var(--vf-fg-3)' }}>{open ? '▼' : '▶'}</span>
      </button>
      {open && children}
    </div>
  )
}

function Fact({ year, label, detail }: { year: string; label: string; detail: string }) {
  return (
    <div style={{ display: 'flex', gap: 12, padding: '8px 0' }}>
      <div style={{ fontFamily: 'var(--vf-font-mono)', fontSize: 12, color: 'var(--bronze-500)', width: 64, flex: '0 0 auto' }}>{year}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--vf-fg-1)' }}>{label}</div>
        <div style={{ fontSize: 12.5, color: 'var(--vf-fg-2)' }}>{detail}</div>
      </div>
    </div>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: 'var(--vf-font-display)', fontStyle: 'italic', fontSize: 14, color: 'var(--vf-fg-4)' }}>{children}</div>
}
