'use client'

/**
 * The family atlas: a full-bleed MapLibre canvas with every overlay INSIDE
 * the map — a floating places panel (list ⇄ detail) on the left, a legend
 * bottom-right. Markers are sized by how much of the record happened there;
 * jade means living family have roots at the place, bronze means the place
 * lives only in the record.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { MapPlaceInfo } from '@/hooks/use-map-data'
import { FamilyScopeBar } from '@/components/layout/family-scope'
import { t } from '@/lib/i18n'

const LIST_CAP = 400

// ── marker styling ──────────────────────────────────────────────────────────

function markerSize(place: MapPlaceInfo): number {
  return 12 + Math.min(16, Math.round(Math.sqrt(place.events.length) * 3))
}

function styleMarker(el: HTMLDivElement, place: MapPlaceInfo, selected: boolean) {
  const size = markerSize(place)
  const alive = place.living.length > 0
  el.style.width = `${size}px`
  el.style.height = `${size}px`
  el.style.borderRadius = '50%'
  el.style.cursor = 'pointer'
  el.style.boxSizing = 'border-box'
  el.style.transition = 'box-shadow 140ms ease, background 140ms ease'
  el.style.background = selected
    ? 'var(--lacquer-500, #8a3324)'
    : alive
      ? 'var(--jade-600, #3c6b53)'
      : 'var(--bronze-500, #a98a5b)'
  el.style.border = '2px solid rgba(250, 247, 240, 0.95)'
  el.style.boxShadow = selected
    ? '0 0 0 4px rgba(138, 51, 36, 0.28), 0 2px 6px rgba(0,0,0,0.35)'
    : '0 1px 4px rgba(0,0,0,0.3)'
  el.style.zIndex = selected ? '3' : alive ? '2' : '1'
}

// ── small UI bits ───────────────────────────────────────────────────────────

const MONO_LABEL = {
  fontFamily: 'var(--vf-font-mono)',
  fontSize: 9,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--vf-fg-3)',
} as const

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div style={{ textAlign: 'center', minWidth: 54 }}>
      <div
        style={{
          fontFamily: 'var(--vf-font-display)',
          fontWeight: 500,
          fontSize: 22,
          lineHeight: 1.1,
          color: 'var(--vf-fg-1)',
        }}
      >
        {value}
      </div>
      <div style={MONO_LABEL}>{label}</div>
    </div>
  )
}

function PlaceRow({
  place,
  onSelect,
}: {
  place: MapPlaceInfo
  onSelect: (place: MapPlaceInfo) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(place)}
      style={{
        display: 'block',
        width: '100%',
        textAlign: 'left',
        background: 'none',
        border: 'none',
        borderTop: '1px dotted var(--vf-border)',
        padding: '9px 2px',
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontWeight: 500,
            fontSize: 14.5,
            color: 'var(--vf-fg-1)',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
        >
          {place.name}
        </span>
        {!place.coords && (
          <span style={{ ...MONO_LABEL, color: 'var(--vf-fg-4)', flexShrink: 0 }}>
            {t('unmapped')}
          </span>
        )}
      </div>
      <div style={{ fontSize: 11, color: 'var(--vf-fg-3)', marginTop: 2 }}>
        {place.placeType && <span>{place.placeType} · </span>}
        {place.events.length === 1
          ? t('1 event')
          : t('{n} events', { n: place.events.length })}
        {place.living.length > 0 && (
          <span style={{ color: 'var(--jade-700)' }}>
            {' '}
            ·{' '}
            <span
              style={{
                display: 'inline-block',
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: 'var(--jade-500)',
                marginRight: 3,
                verticalAlign: 'middle',
              }}
            />
            {t('{n} living', { n: place.living.length })}
          </span>
        )}
      </div>
    </button>
  )
}

// ── the component ───────────────────────────────────────────────────────────

export function FamilyMap({
  places,
  loading,
  totals,
}: {
  places: MapPlaceInfo[]
  loading: boolean
  totals: { places: number; mapped: number; placedEvents: number }
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>())
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const didFitRef = useRef(false)
  const [mapObj, setMapObj] = useState<maplibregl.Map | null>(null)
  const [selectedHandle, setSelectedHandle] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const placeByHandle = useMemo(() => {
    const map = new Map<string, MapPlaceInfo>()
    for (const place of places) map.set(place.handle, place)
    return map
  }, [places])
  const selected = selectedHandle ? (placeByHandle.get(selectedHandle) ?? null) : null

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return places
    return places.filter(
      (place) =>
        place.name.toLowerCase().includes(query) ||
        place.hierarchy.some((part) => part.toLowerCase().includes(query))
    )
  }, [places, search])

  // Init the map once — DEFERRED by one tick. Under React StrictMode the
  // effect runs, cleans up, and re-runs immediately; constructing a real
  // MapLibre map in that 10ms churn tears down its shared worker pool while
  // it is still booting, after which style/tile events arrive seconds late or
  // never. Deferring creation lets the throwaway first pass cancel before a
  // map is ever built, so exactly one instance boots — cleanly.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const markers = markersRef.current
    const timer = setTimeout(() => {
      if (mapRef.current) return
      const map = new maplibregl.Map({
        container,
        style: {
          version: 8,
          sources: {
            'osm-tiles': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            },
          },
          layers: [
            { id: 'osm-tiles', type: 'raster', source: 'osm-tiles', minzoom: 0, maxzoom: 19 },
          ],
        },
        center: [40, 25],
        zoom: 1.6,
      })
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
      map.addControl(new maplibregl.ScaleControl(), 'bottom-left')
      mapRef.current = map
      setMapObj(map)
    }, 0)
    return () => {
      clearTimeout(timer)
      mapRef.current?.remove()
      mapRef.current = null
      markers.clear()
      didFitRef.current = false
      setMapObj(null)
    }
  }, [])

  // (Re)build markers when the map exists and data arrives. Markers are DOM
  // overlays — they don't need to wait for the basemap style to finish.
  useEffect(() => {
    const map = mapObj
    if (!map) return
    for (const { marker } of markersRef.current.values()) marker.remove()
    markersRef.current.clear()

    const bounds = new maplibregl.LngLatBounds()
    for (const place of places) {
      if (!place.coords) continue
      const el = document.createElement('div')
      styleMarker(el, place, false)
      el.addEventListener('click', (event) => {
        event.stopPropagation()
        setSelectedHandle(place.handle)
      })
      el.addEventListener('mouseenter', () => {
        popupRef.current?.remove()
        popupRef.current = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: markerSize(place) / 2 + 6,
        })
          .setLngLat(place.coords as [number, number])
          .setHTML(
            `<div style="font-family: Georgia, serif; font-size: 13px; line-height: 1.35;">` +
              `<strong>${place.name.replace(/</g, '&lt;')}</strong><br/>` +
              `<span style="font-size: 11px; color: #6b5f4e;">${
                place.events.length === 1
                  ? t('1 event')
                  : t('{n} events', { n: place.events.length })
              }` +
              (place.living.length > 0
                ? ` · ${t('{n} living', { n: place.living.length })}`
                : '') +
              `</span></div>`
          )
          .addTo(map)
      })
      el.addEventListener('mouseleave', () => {
        popupRef.current?.remove()
        popupRef.current = null
      })
      const marker = new maplibregl.Marker({ element: el }).setLngLat(place.coords).addTo(map)
      markersRef.current.set(place.handle, { marker, el })
      bounds.extend(place.coords)
    }

    if (!didFitRef.current && !bounds.isEmpty()) {
      // Keep markers clear of the floating panel; cameraForBounds instead of
      // fitBounds because the latter silently no-ops when bounds + padding
      // can't fit the canvas (e.g. world-spanning trees on small windows).
      const panelPad = map.getContainer().clientWidth > 700 ? 380 : 40
      const camera = map.cameraForBounds(bounds, {
        padding: { top: 48, right: 48, bottom: 48, left: panelPad },
        maxZoom: 6,
      })
      if (camera) map.jumpTo(camera)
      else map.jumpTo({ center: bounds.getCenter(), zoom: 1.2 })
      didFitRef.current = true
    }
  }, [places, mapObj])

  // Reflect selection on the markers, and fly to it.
  useEffect(() => {
    for (const [handle, { el }] of markersRef.current) {
      const place = placeByHandle.get(handle)
      if (place) styleMarker(el, place, handle === selectedHandle)
    }
    const map = mapObj
    if (map && selected?.coords) {
      const type = selected.placeType
      const zoom = type === 'Country' ? 5 : type === 'State' || type === 'Region' ? 7 : 10
      const panelPad = map.getContainer().clientWidth > 700 ? 360 : 0
      map.flyTo({
        center: selected.coords,
        zoom: Math.max(map.getZoom(), zoom),
        padding: { left: panelPad },
        speed: 1.6,
      })
    }
  }, [selectedHandle, selected, placeByHandle, mapObj])

  const panelStyle = {
    position: 'absolute',
    top: 14,
    left: 14,
    bottom: 14,
    width: 'min(340px, calc(100vw - 28px))',
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(250, 247, 240, 0.94)',
    backdropFilter: 'blur(6px)',
    border: '1px solid var(--vf-border-strong)',
    borderRadius: 12,
    boxShadow: 'var(--vf-shadow-md, 0 6px 24px rgba(0,0,0,0.14))',
    overflow: 'hidden',
    zIndex: 5,
  } as const

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />

      {/* ── floating panel: list ⇄ detail ── */}
      <div style={panelStyle}>
        {selected ? (
          /* ─ place detail ─ */
          <>
            <div style={{ padding: '14px 16px 12px', borderBottom: '1px solid var(--vf-border)' }}>
              <button
                type="button"
                onClick={() => setSelectedHandle(null)}
                style={{
                  ...MONO_LABEL,
                  color: 'var(--lacquer-600)',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  marginBottom: 8,
                }}
              >
                {t('← All places')}
              </button>
              <h2
                style={{
                  fontFamily: 'var(--vf-font-display)',
                  fontWeight: 500,
                  fontSize: 22,
                  lineHeight: 1.15,
                  color: 'var(--vf-fg-1)',
                  margin: 0,
                }}
              >
                {selected.name}
              </h2>
              {selected.hierarchy.length > 0 && (
                <div
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontStyle: 'italic',
                    fontSize: 12.5,
                    color: 'var(--vf-fg-3)',
                    marginTop: 2,
                  }}
                >
                  {selected.hierarchy.join(' · ')}
                </div>
              )}
              <div style={{ ...MONO_LABEL, marginTop: 6 }}>
                {[selected.placeType, selected.grampsId, !selected.coords && t('no coordinates')]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              <div style={{ display: 'flex', gap: 18, marginTop: 12 }}>
                <Stat value={selected.events.length} label="events" />
                <Stat value={selected.peopleCount} label="people" />
                <Stat value={selected.living.length} label="living" />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px 16px' }}>
              {selected.living.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ ...MONO_LABEL, color: 'var(--jade-700)', marginBottom: 6 }}>
                    {t('· Living, roots here')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selected.living.map((person) => (
                      <Link
                        key={person.handle}
                        href={`/people/${person.handle}`}
                        style={{
                          fontSize: 12,
                          color: 'var(--jade-700)',
                          background: 'rgba(60, 107, 83, 0.08)',
                          border: '1px solid rgba(60, 107, 83, 0.25)',
                          borderRadius: 999,
                          padding: '3px 10px',
                          textDecoration: 'none',
                        }}
                      >
                        {person.name}
                      </Link>
                    ))}
                  </div>
                  {!selected.hasResidence && (
                    <div
                      style={{
                        fontFamily: 'var(--vf-font-display)',
                        fontStyle: 'italic',
                        fontSize: 11.5,
                        color: 'var(--vf-fg-4)',
                        marginTop: 6,
                      }}
                    >
                      {t('Born or married here — the tree records no home addresses yet.')}
                    </div>
                  )}
                </div>
              )}

              <div style={{ ...MONO_LABEL, marginBottom: 4 }}>{t('· What happened here')}</div>
              {selected.events.length === 0 ? (
                <div
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontStyle: 'italic',
                    fontSize: 13,
                    color: 'var(--vf-fg-3)',
                    padding: '6px 0',
                  }}
                >
                  {t('No recorded events at this place.')}
                </div>
              ) : (
                selected.events.map((event) => (
                  <div
                    key={event.handle}
                    style={{ borderTop: '1px dotted var(--vf-border)', padding: '8px 0' }}
                  >
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                      <span
                        style={{
                          fontFamily: 'var(--vf-font-mono)',
                          fontSize: 11,
                          color: 'var(--bronze-700)',
                          minWidth: 34,
                        }}
                      >
                        {event.year ?? '—'}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--vf-fg-2)', minWidth: 0 }}>
                        <span style={{ fontWeight: 500, color: 'var(--vf-fg-1)' }}>
                          {t(event.type)}
                        </span>
                        {event.people.length > 0 && (
                          <>
                            {' · '}
                            {event.people.map((person, index) => (
                              <span key={person.handle}>
                                {index > 0 && ' & '}
                                <Link
                                  href={`/people/${person.handle}`}
                                  style={{ color: 'var(--vf-fg-2)', textDecorationColor: 'var(--vf-border-strong)' }}
                                >
                                  {person.name}
                                </Link>
                              </span>
                            ))}
                          </>
                        )}
                        {event.description && (
                          <span style={{ color: 'var(--vf-fg-3)' }}> — {event.description}</span>
                        )}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          /* ─ places list ─ */
          <>
            <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--vf-border)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '4px 10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <h2
                    style={{
                      fontFamily: 'var(--vf-font-display)',
                      fontWeight: 500,
                      fontSize: 19,
                      color: 'var(--vf-fg-1)',
                      margin: 0,
                    }}
                  >
                    {t('Places')}
                  </h2>
                  {/* Which family's places — the map is full-bleed, so the
                      selector every scoped page carries lives in this panel. */}
                  <FamilyScopeBar inline />
                </div>
                <span style={MONO_LABEL}>
                  {t('{mapped} of {total} mapped', {
                    mapped: totals.mapped,
                    total: totals.places,
                  })}
                </span>
              </div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('Find a place…')}
                style={{
                  width: '100%',
                  marginTop: 10,
                  padding: '7px 10px',
                  fontSize: 13,
                  fontFamily: 'var(--vf-font-sans)',
                  color: 'var(--vf-fg-1)',
                  background: '#fff',
                  border: '1px solid var(--vf-border-strong)',
                  borderRadius: 8,
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 14px 12px' }}>
              {loading ? (
                <div
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontStyle: 'italic',
                    fontSize: 13.5,
                    color: 'var(--vf-fg-3)',
                    padding: '14px 2px',
                  }}
                >
                  {t('Reading the record…')}
                </div>
              ) : filtered.length === 0 ? (
                <div
                  style={{
                    fontFamily: 'var(--vf-font-display)',
                    fontStyle: 'italic',
                    fontSize: 13.5,
                    color: 'var(--vf-fg-3)',
                    padding: '14px 2px',
                  }}
                >
                  {t('No places match “{query}”.', { query: search })}
                </div>
              ) : (
                <>
                  {filtered.slice(0, LIST_CAP).map((place) => (
                    <PlaceRow key={place.handle} place={place} onSelect={(p) => setSelectedHandle(p.handle)} />
                  ))}
                  {filtered.length > LIST_CAP && (
                    <div style={{ ...MONO_LABEL, padding: '10px 2px' }}>
                      +{filtered.length - LIST_CAP} {t('more — refine the search')}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── legend ── */}
      <div
        style={{
          position: 'absolute',
          right: 14,
          bottom: 26,
          background: 'rgba(250, 247, 240, 0.92)',
          border: '1px solid var(--vf-border)',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 11,
          color: 'var(--vf-fg-2)',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <span>
          <span
            style={{
              display: 'inline-block',
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: 'var(--jade-600)',
              marginRight: 6,
            }}
          />
          {t('living family have roots here')}
        </span>
        <span>
          <span
            style={{
              display: 'inline-block',
              width: 9,
              height: 9,
              borderRadius: '50%',
              background: 'var(--bronze-500)',
              marginRight: 6,
            }}
          />
          {t('lives in the record · size = events')}
        </span>
      </div>
    </div>
  )
}
