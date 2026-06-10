'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, PersonNode } from '../base/types'
import { getTreePeople } from '@/lib/api/tree'
import {
  CARD_W,
  CARD_H,
  COL_STEP,
  LEAF_PITCH,
  PH_PITCH,
  ROW_STEP,
  V_LEAF_PITCH,
  V_PH_PITCH,
  CONNECTOR,
  PersonCard,
  PlaceholderCard,
  bracketPath,
  slotW,
  slotH,
} from '../pedigree/PedigreeCard'

const DEFAULT_ANCESTOR_GENERATIONS = 3

interface Slot {
  person?: PersonNode // undefined → "+ Add father/mother" placeholder
  role: 'root' | 'father' | 'mother'
  gen: number
  x: number
  y: number
  parents?: [Slot, Slot] // [father, mother] slots, present for known people below maxGen
}

// Pedigree of the root person's direct ancestors with explicit add-parent
// slots where the record stops — the classic MyHeritage-style ancestor chart.
// Horizontal: root left, ancestors to the right (father branch above).
// Vertical: root at the bottom, ancestors stacked above (father branch left).
export function AncestorChart({ personId, onPersonSelect, settings }: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const gRef = useRef<SVGGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const maxGen = Math.min(
    Math.max(settings?.ancestorGenerations ?? DEFAULT_ANCESTOR_GENERATIONS, 2),
    5
  )
  const nameFormat = settings?.nameDisplayFormat ?? 'surname-first'
  const orientation = settings?.pedigreeOrientation ?? 'horizontal'

  // ---- Load the root's ancestors -------------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const data = await getTreePeople(personId, maxGen, 1, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError('No data found for this person')
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading ancestor data:', err)
        if (!cancelled) setError('Failed to load ancestors')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, maxGen])

  // ---- Build + lay out the pedigree slots ----------------------------------
  const { slots, treeW, treeH } = useMemo(() => {
    const empty = { slots: [] as Slot[], treeW: 0, treeH: 0 }
    if (people.length === 0) return empty
    const root = people.find((p) => p.gramps_id === personId)
    if (!root) return empty

    const horizontal = orientation === 'horizontal'
    const byHandle = new Map(people.map((p) => [p.handle, p]))
    const resolve = (ref: unknown): PersonNode | undefined => {
      if (!ref || typeof ref !== 'string') return undefined
      return byHandle.get(ref) ?? people.find((p) => p.gramps_id === ref)
    }

    // Every known person below the generation cap gets two parent slots —
    // a known ancestor when recorded, an add-parent placeholder when not.
    const build = (person: PersonNode | undefined, role: Slot['role'], gen: number): Slot => {
      const slot: Slot = { person, role, gen, x: 0, y: 0 }
      if (person && gen < maxGen) {
        const pf = person.extended?.primary_parent_family as
          | { father?: string; mother?: string; father_handle?: string; mother_handle?: string }
          | undefined
        slot.parents = [
          build(resolve(pf?.father ?? pf?.father_handle), 'father', gen + 1),
          build(resolve(pf?.mother ?? pf?.mother_handle), 'mother', gen + 1),
        ]
      }
      return slot
    }

    // Leaves take cross-axis space in order (father branch first); every
    // ancestor sits at the midpoint of its own two parent slots. The cross
    // axis is vertical when the chart flows left-to-right, horizontal when
    // it flows top-to-bottom.
    let cursor = 0
    const assign = (slot: Slot): number => {
      let cross: number
      if (slot.parents) {
        const a = assign(slot.parents[0])
        const b = assign(slot.parents[1])
        cross = (a + b) / 2
      } else {
        const pitch = slot.person
          ? horizontal ? LEAF_PITCH : V_LEAF_PITCH
          : horizontal ? PH_PITCH : V_PH_PITCH
        cross = cursor + pitch / 2
        cursor += pitch
      }
      if (horizontal) {
        slot.x = slot.gen * COL_STEP + CARD_W / 2
        slot.y = cross
      } else {
        slot.x = cross
      }
      return cross
    }

    const rootSlot = build(root, 'root', 0)
    assign(rootSlot)

    const flat: Slot[] = []
    const collect = (s: Slot) => {
      flat.push(s)
      s.parents?.forEach(collect)
    }
    collect(rootSlot)

    // Vertical rows count down from the deepest generation so the root lands
    // at the bottom of the chart.
    if (!horizontal) {
      const deepest = Math.max(...flat.map((s) => s.gen))
      flat.forEach((s) => {
        s.y = (deepest - s.gen) * ROW_STEP + CARD_H / 2
      })
    }

    const w = Math.max(...flat.map((s) => s.x + slotW(s) / 2))
    const h = Math.max(...flat.map((s) => s.y + slotH(s) / 2))
    return { slots: flat, treeW: w, treeH: h }
  }, [people, personId, maxGen, orientation])

  // ---- Pan / zoom + initial fit ---------------------------------------------
  useEffect(() => {
    if (!svgRef.current || !gRef.current || !containerRef.current || slots.length === 0) return
    const svg = d3.select(svgRef.current)
    const g = d3.select(gRef.current)
    const { width, height } = containerRef.current.getBoundingClientRect()

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on('zoom', (event) => g.attr('transform', event.transform.toString()))
    svg.call(zoom)

    const fitW = treeW + 120
    const fitH = treeH + 120
    const scale = Math.min(width / fitW, height / fitH, 1)
    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(width / 2 - (treeW / 2) * scale, height / 2 - (treeH / 2) * scale)
        .scale(scale)
    )
    return () => {
      svg.on('.zoom', null)
    }
  }, [slots, treeW, treeH])

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{ color: 'var(--bronze-500)', fontFamily: 'var(--vf-font-mono)', fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase' }}
      >
        <p>Tracing the line back…</p>
      </div>
    )
  }

  if (error || slots.length === 0) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: 'var(--lacquer-600)' }}>
        <p>{error || 'No data'}</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="h-full w-full" style={{ cursor: 'grab' }}>
      <svg ref={svgRef} width="100%" height="100%">
        <g ref={gRef}>
          {/* Connectors (under the cards): child edge → bracket → parent edge */}
          {slots
            .filter((s) => s.parents)
            .map((s, i) =>
              s.parents!.map((p, j) => {
                const from =
                  orientation === 'horizontal'
                    ? { x: s.x + CARD_W / 2, y: s.y }
                    : { x: s.x, y: s.y - CARD_H / 2 }
                const to =
                  orientation === 'horizontal'
                    ? { x: p.x - slotW(p) / 2, y: p.y }
                    : { x: p.x, y: p.y + slotH(p) / 2 }
                return (
                  <path
                    key={`conn-${i}-${j}`}
                    d={bracketPath(orientation, from, to)}
                    fill="none"
                    stroke={CONNECTOR}
                    strokeWidth={1.5}
                  />
                )
              })
            )}

          {slots.map((s, i) =>
            s.person ? (
              <PersonCard
                key={`card-${i}`}
                slot={s}
                isRoot={s.role === 'root'}
                nameFormat={nameFormat}
                onSelect={onPersonSelect}
              />
            ) : (
              <PlaceholderCard key={`card-${i}`} slot={s} label={`+ Add ${s.role}`} />
            )
          )}
        </g>
      </svg>
    </div>
  )
}
