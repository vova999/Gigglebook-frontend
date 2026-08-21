'use client'

import '@/app/vietfam.css'
import { useState, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Network, CircleDot, Home, Settings, Crown, ListTree, GitFork } from 'lucide-react'
import { RelationshipGraph } from '@/components/charts/relationship/RelationshipGraph'
import { AncestorChart } from '@/components/charts/ancestor/AncestorChart'
import { DescendantChart } from '@/components/charts/descendant/DescendantChart'
import { FanChart } from '@/components/charts/fan/FanChart'
import { PersonSelector } from '@/components/forms/person-selector'
import { usePeople } from '@/hooks/use-people'
import { isGrampsId, peopleApi } from '@/lib/api/people'
import { useHouses } from '@/hooks/use-houses'
import { useHomePerson } from '@/hooks/use-home-person'
import { pickRootPerson } from '@/lib/tree/root-person'
import { TreeSettingsDialog, getTreeSettings, DEFAULT_TREE_SETTINGS } from './components/TreeSettings'
import { PersonPanel } from './components/PersonPanel'
import { AddRelativeDialog, type AddRelativeRequest } from '@/components/tree/add-relative-dialog'
import { usePermission } from '@/contexts/auth-context'
import { FamilyScopeBar } from '@/components/layout/family-scope'
import type { BaseChartProps, TreeSettings } from '@/components/charts/base/types'
import { t } from '@/lib/i18n'

type TreeView = 'family' | 'ancestor' | 'descendant' | 'fan'

export default function TreePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [view, setView] = useState<TreeView>('family')
  const [rootPersonId, setRootPersonId] = useState<string | null>(null)
  // A `?person=` handle is being translated into a Gramps ID. The root is
  // legitimately unset meanwhile, and that must read as "loading", not as
  // "nobody chose a root" — see the canvas below.
  const [resolvingRoot, setResolvingRoot] = useState(false)
  // Bumped every time the reader picks a root themselves, so an in-flight
  // `?person=` lookup can tell that it has been overtaken.
  const rootChoice = useRef(0)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [treeSettings, setTreeSettings] = useState<TreeSettings>(DEFAULT_TREE_SETTINGS)
  const [addRequest, setAddRequest] = useState<AddRelativeRequest | null>(null)
  // Bumped after a successful add: it is part of the chart's key, so the tree
  // remounts and refetches rather than showing a family that is now stale.
  const [treeVersion, setTreeVersion] = useState(0)
  const queryClient = useQueryClient()

  // Creating a Family rewrites the people it links, so Gramps requires BOTH
  // permissions — asking for only one would offer a "+" that 403s on submit.
  const canAdd = usePermission('canAdd')
  const canEdit = usePermission('canEdit')
  const canAddPeople = canAdd && canEdit

  // localStorage is browser-only — hydrate saved settings after mount.
  useEffect(() => {
    setTreeSettings(getTreeSettings())
  }, [])

  // Only the count is wanted here, so ask for a single row and read the
  // total off the header — not the whole tree.
  const { totalCount } = usePeople({ page: 1, pageSize: 1 })
  // Your place in this family: the saved home person, else whoever you
  // claimed. Arrives a beat after mount, hence the second effect below.
  const home = useHomePerson()
  const { activeId } = useHouses()

  // Explicit navigation wins and is settled at mount: ?person / ?view.
  //
  // `?person=` is a Gramps ID, but a bookmark or an older link can carry a
  // handle — and the charts' filter rules return nothing at all for one, so
  // the tree would say "No data found for this person" about someone who
  // plainly exists. Translate it first.
  //
  // One effect, not two: seeding the raw ref and correcting it afterwards
  // mounted the chart on an unresolvable root, so every handle link paid for
  // a doomed fetch and a full remount, and flashed the error chart whenever
  // that fetch won the race. An ID needs no request and is set at once; a
  // handle leaves the root unset (the "choose someone" state) for the one
  // request it takes to translate.
  useEffect(() => {
    const personParam = searchParams.get('person')
    const viewParam = searchParams.get('view') as TreeView | null
    if (viewParam === 'family' || viewParam === 'ancestor' || viewParam === 'descendant' || viewParam === 'fan') setView(viewParam)
    if (!personParam) {
      setResolvingRoot(false)
      return
    }
    if (isGrampsId(personParam)) {
      setResolvingRoot(false)
      setRootPersonId(personParam)
      return
    }
    let cancelled = false
    // Whoever the reader picks WHILE this is in flight outranks the URL. The
    // cleanup below can't cover that on its own: `pushUrl` navigates with
    // `history.replaceState`, so choosing a root does not necessarily
    // re-run this effect to cancel it, and the late reply would otherwise
    // yank the chart back to the person named in the URL.
    const pick = rootChoice.current
    setResolvingRoot(true)
    peopleApi
      .grampsIdFor(personParam)
      // A lookup that fails outright still has to open on someone: fall back
      // to the raw ref so the chart's own not-found path reports it, rather
      // than leaving the page permanently empty.
      .catch(() => personParam)
      .then((grampsId) => {
        if (cancelled) return
        setResolvingRoot(false)
        if (rootChoice.current !== pick) return
        setRootPersonId(grampsId)
      })
    return () => {
      cancelled = true
    }
  }, [searchParams])

  // Nobody named in the URL → open the tree on you. Guarded by `rootPersonId`
  // so a claim resolving late can never yank the chart out from under a
  // person who has already chosen a root themselves.
  //
  // `?person=` is deliberately NOT passed through to `pickRootPerson` here,
  // even though it outranks both of these: the effect above owns that case,
  // and while it is translating a handle the root is legitimately still unset.
  // Reading the param here would set the chart to the untranslated ref in the
  // very window that effect exists to avoid.
  useEffect(() => {
    if (rootPersonId || searchParams.get('person')) return
    const choice = pickRootPerson({
      stored: home.source === 'setting' ? home.grampsId : null,
      claimed: home.source === 'claim' ? home.grampsId : null,
    })
    if (choice) setRootPersonId(choice.grampsId)
  }, [home.grampsId, home.source, rootPersonId, searchParams])

  const pushUrl = (root: string, v: TreeView) => {
    const params = new URLSearchParams(window.location.search)
    params.set('person', root)
    params.set('view', v)
    window.history.replaceState(null, '', `?${params.toString()}`)
  }

  const handleSetRoot = (grampsId?: string) => {
    if (!grampsId) return
    rootChoice.current += 1
    setRootPersonId(grampsId)
    setSelectedPersonId(null)
    pushUrl(grampsId, view)
  }

  const handleSelect = (grampsId: string) => setSelectedPersonId(grampsId)

  const handleHome = () => {
    if (home.grampsId) handleSetRoot(home.grampsId)
  }

  const switchView = (v: TreeView) => {
    setView(v)
    if (rootPersonId) pushUrl(rootPersonId, v)
  }

  const handleAddRelative: NonNullable<BaseChartProps['onAddRelative']> = (anchor, kind, nameOf) =>
    setAddRequest({ anchor, kind, nameOf })

  return (
    <div
      className="vietfam"
      style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 4rem)', overflow: 'hidden' }}
    >
      {/* ---------------- Header ---------------- */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '12px 24px',
          borderBottom: '1px solid var(--vf-border)',
          background: 'var(--vf-bg-elevated)',
          flex: '0 0 auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--vf-font-display)', fontWeight: 500, fontSize: 19, color: 'var(--vf-fg-1)', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
            {t('The family tree')}
          </span>
          {/* Which family's tree — the canvas is full-bleed, so the selector
              every scoped page carries sits in this title row instead. */}
          <FamilyScopeBar inline />
          <span
            style={{
              marginLeft: 4,
              paddingLeft: 16,
              borderLeft: '1px solid var(--vf-border)',
              fontFamily: 'var(--vf-font-mono)',
              fontSize: 9,
              letterSpacing: '0.16em',
              color: 'var(--bronze-500)',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}
          >
            {t('{n} people', { n: totalCount || '—' })}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* View switcher */}
          <div style={{ display: 'flex', gap: 2, background: 'var(--vf-bg-subtle)', padding: 3, borderRadius: 10 }}>
            <ViewBtn active={view === 'family'} onClick={() => switchView('family')} icon={<Network size={14} />} label={t('Family')} />
            <ViewBtn active={view === 'ancestor'} onClick={() => switchView('ancestor')} icon={<ListTree size={14} />} label={t('Ancestors')} />
            <ViewBtn active={view === 'descendant'} onClick={() => switchView('descendant')} icon={<GitFork size={14} />} label={t('Descendants')} />
            <ViewBtn active={view === 'fan'} onClick={() => switchView('fan')} icon={<CircleDot size={14} />} label={t('Fan')} />
          </div>

          <button className="vf-btn vf-btn-ghost" style={{ fontSize: 12, padding: '7px 12px' }} onClick={() => setSettingsOpen(true)}>
            <Settings size={14} /> {t('Settings')}
          </button>
        </div>
      </header>

      {/* ---------------- Toolbar (root person control) ---------------- */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 24px',
          borderBottom: '1px solid var(--vf-border)',
          background: 'var(--vf-bg)',
          flex: '0 0 auto',
        }}
      >
        <span className="vf-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Crown size={13} style={{ color: 'var(--lacquer-500)' }} /> {t('Root person')}
        </span>
        <div style={{ minWidth: 260 }}>
          <PersonSelector
            value={rootPersonId ?? undefined}
            onChange={handleSetRoot}
            useGrampsId
            label=""
            placeholder={t('Search for a root person…')}
            className="vf-root-selector"
          />
        </div>
        <button
          className="vf-btn vf-btn-secondary"
          style={{
            fontSize: 12,
            padding: '8px 12px',
            opacity: home.grampsId ? 1 : 0.45,
            cursor: home.grampsId ? 'pointer' : 'not-allowed',
          }}
          onClick={handleHome}
          disabled={!home.grampsId}
          title={
            home.source === 'claim'
              ? t('Back to your own place in the tree')
              : home.grampsId
                ? t('Reset to your home person')
                : t('Claim your place in the tree and it becomes your centre')
          }
        >
          <Home size={14} /> {home.source === 'claim' ? t('Me') : t('Home')}
        </button>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--vf-font-display)', fontStyle: 'italic', fontSize: 13, color: 'var(--vf-fg-3)' }}>
          {view === 'family'
            ? t('Relationships around the root person')
            : view === 'ancestor'
              ? t('Direct ancestors of the root person')
              : view === 'descendant'
                ? t('Descendants of the root person')
                : t('Ancestor fan from the root person')}
        </span>
      </div>

      {/* ---------------- Canvas ---------------- */}
      <div style={{ position: 'relative', flex: 1, overflow: 'hidden', background: 'var(--vf-bg)' }}>
        {/* subtle paper grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'linear-gradient(rgba(58,48,36,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(58,48,36,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            pointerEvents: 'none',
          }}
        />

        {!rootPersonId ? (
          // Don't flash "choose a root person" at someone who has claimed —
          // their own record is a beat away — nor at someone who followed a
          // link naming the person, while we turn their handle into an id.
          home.isLoading || resolvingRoot ? (
            <Resolving />
          ) : (
            <EmptyState onPick={handleSetRoot} familyId={activeId} />
          )
        ) : (
          <div style={{ position: 'absolute', inset: 0 }}>
            {view === 'family' ? (
              <RelationshipGraph
                key={`family-${rootPersonId}-${treeVersion}`}
                personId={rootPersonId}
                onPersonSelect={handleSelect}
                onSetRoot={handleSetRoot}
                settings={treeSettings}
                canEdit={canAddPeople}
                onAddRelative={handleAddRelative}
              />
            ) : view === 'ancestor' ? (
              <AncestorChart
                key={`ancestor-${rootPersonId}-${treeVersion}`}
                personId={rootPersonId}
                onPersonSelect={handleSelect}
                settings={treeSettings}
                canEdit={canAddPeople}
                onAddRelative={handleAddRelative}
              />
            ) : view === 'descendant' ? (
              <DescendantChart
                key={`descendant-${rootPersonId}-${treeVersion}`}
                personId={rootPersonId}
                onPersonSelect={handleSelect}
                settings={treeSettings}
                canEdit={canAddPeople}
                onAddRelative={handleAddRelative}
              />
            ) : (
              <FanChart
                key={`fan-${rootPersonId}-${treeVersion}`}
                personId={rootPersonId}
                onPersonSelect={handleSelect}
                settings={treeSettings}
                canEdit={canAddPeople}
                onAddRelative={handleAddRelative}
              />
            )}
          </div>
        )}

        {/* Legend */}
        {rootPersonId && (
          <div
            style={{
              position: 'absolute',
              left: 20,
              bottom: 20,
              background: 'var(--vf-bg-elevated)',
              border: '1px solid var(--vf-border)',
              borderRadius: 8,
              padding: '10px 14px',
              boxShadow: 'var(--vf-shadow-sm)',
              fontSize: 11,
              color: 'var(--vf-fg-3)',
              display: 'flex',
              gap: 16,
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="vf-alive" style={{ width: 8, height: 8 }} /> {t('Living')}
            </span>
            <span style={{ fontFamily: 'var(--vf-font-mono)', letterSpacing: '0.08em' }}>{t('Pan · drag · Zoom · scroll')}</span>
          </div>
        )}

        {/* Person detail panel */}
        {selectedPersonId && (
          <PersonPanel
            grampsId={selectedPersonId}
            isRoot={selectedPersonId === rootPersonId}
            onClose={() => setSelectedPersonId(null)}
            onSetRoot={handleSetRoot}
            onSelectPerson={handleSelect}
          />
        )}
      </div>

      <AddRelativeDialog
        request={addRequest}
        onOpenChange={(open) => !open && setAddRequest(null)}
        onAdded={(created, { openEditor }) => {
          setAddRequest(null)
          // Bumped even when navigating away, so coming back to the tree
          // shows the new person rather than a stale chart.
          setTreeVersion((version) => version + 1)
          // The header's "N people" and every person list are now one short,
          // and the dialog may have minted a brand-new place.
          queryClient.invalidateQueries({ queryKey: ['people'] })
          queryClient.invalidateQueries({ queryKey: ['places'] })
          if (openEditor) {
            router.push(`/people/${created.handle}/edit`)
          } else if (created.grampsId) {
            // Open the panel on whoever was just added, so the next thing
            // they want to record is one click away.
            setSelectedPersonId(created.grampsId)
          }
        }}
      />

      <TreeSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        activeView={view === 'family' ? 'relationship' : view}
        settings={treeSettings}
        onSettingsChange={setTreeSettings}
      />
    </div>
  )
}

function ViewBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 7,
        padding: '7px 14px',
        border: 'none',
        borderRadius: 7,
        cursor: 'pointer',
        fontFamily: 'var(--vf-font-sans)',
        fontSize: 13,
        fontWeight: active ? 600 : 450,
        background: active ? 'var(--lacquer-500)' : 'transparent',
        color: active ? '#fff' : 'var(--vf-fg-2)',
        boxShadow: active ? '0 2px 6px rgba(178,58,42,0.22)' : 'none',
        transition: 'all 180ms var(--vf-ease)',
      }}
    >
      {icon}
      {label}
    </button>
  )
}

function Resolving() {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontFamily: 'var(--vf-font-display)', fontStyle: 'italic', fontSize: 15, color: 'var(--vf-fg-3)' }}>
        {t('Finding your place in the tree…')}
      </span>
    </div>
  )
}

function EmptyState({ onPick, familyId }: { onPick: (grampsId?: string) => void; familyId: string | null }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', maxWidth: 420, padding: 24 }}>
        <div className="vf-eyebrow" style={{ marginBottom: 12 }}>{t('· Begin the tree')}</div>
        <h2 style={{ fontFamily: 'var(--vf-font-display)', fontWeight: 500, fontSize: 34, lineHeight: 1.1, color: 'var(--vf-fg-1)', margin: '0 0 10px' }}>
          {t('Choose a')} <em style={{ color: 'var(--lacquer-600)' }}>{t('root person')}</em> {t('to begin.')}
        </h2>
        <p style={{ fontSize: 14, color: 'var(--vf-fg-3)', margin: '0 0 20px' }}>
          {t('The tree grows outward from whoever you place at its centre. You can change them at any time.')}
        </p>
        <div style={{ display: 'inline-block', minWidth: 280, textAlign: 'left' }}>
          <PersonSelector onChange={onPick} useGrampsId label="" placeholder={t('Search for a person…')} />
        </div>
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Reaching this screen means nobody has told us who you are here.
              Claiming your record makes the tree open on you from now on. */}
          {familyId && (
            <Link href={`/family/${familyId}`} style={{ fontFamily: 'var(--vf-font-display)', fontStyle: 'italic', fontSize: 14, color: 'var(--lacquer-600)' }}>
              {t('Are you in this tree? Find yourself →')}
            </Link>
          )}
          <Link href="/people" style={{ fontFamily: 'var(--vf-font-display)', fontStyle: 'italic', fontSize: 14, color: 'var(--vf-fg-3)' }}>
            {t('Or browse all people →')}
          </Link>
        </div>
      </div>
    </div>
  )
}
