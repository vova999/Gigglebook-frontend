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
  ROW_STEP,
  V_LEAF_PITCH,
  CONNECTOR,
  PersonCard,
  bracketPath,
} from '../pedigree/PedigreeCard'

const DEFAULT_DESCENDANT_GENERATIONS = 3

interface Slot {
  person: PersonNode
  gen: number
  x: number
  y: number
  children?: Slot[]
}

// Pedigree of the root person's descendants — same presentation as the
// ancestors chart, flowing down the generations instead of back.
// Horizontal: root left, descendants to the right. Vertical: root at the
// top, descendants flowing down. The gia phả convention is configurable:
// daughters' children (cháu ngoại) can be included or the tree can follow
// sons' lines only.
export function DescendantChart({ personId, onPersonSelect, settings }: BaseChartProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const gRef = useRef<SVGGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const maxGen = Math.min(
    Math.max(settings?.descendantGenerations ?? DEFAULT_DESCENDANT_GENERATIONS, 2),
    5
  )
  const includeMaternal = settings?.includeMaternalDescendants ?? true
  const nameFormat = settings?.nameDisplayFormat ?? 'surname-first'
  const orientation = settings?.pedigreeOrientation ?? 'horizontal'

  // ---- Load the root's descendants ------------------------------------------
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const data = await getTreePeople(personId, 1, maxGen, 'en')
        if (cancelled) return
        if (!data || data.length === 0) {
          setError('No data found for this person')
          setPeople([])
          return
        }
        setPeople(data)
      } catch (err) {
        console.error('Error loading descendant data:', err)
        if (!cancelled) setError('Failed to load descendants')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, maxGen])

  // ---- Build + lay out the descendant slots ---------------------------------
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

    // A person's children across all their families, in record order. The raw
    // family objects carry child refs either as plain handles or {ref} objects.
    type ChildRef = string | { ref?: string; handle?: string }
    const childrenOf = (person: PersonNode): PersonNode[] => {
      const families = (person.extended?.families ?? []) as Array<{
        children?: ChildRef[]
        child_ref_list?: ChildRef[]
      }>
      const seen = new Set<string>()
      const kids: PersonNode[] = []
      families.forEach((f) => {
        const refs = f?.children ?? f?.child_ref_list ?? []
        refs.forEach((c) => {
          const child = resolve(typeof c === 'string' ? c : c?.ref ?? c?.handle)
          if (child && !seen.has(child.handle)) {
            seen.add(child.handle)
            kids.push(child)
          }
        })
      })
      return kids
    }

    // Gramps gender: 0 = female, 1 = male. With the maternal line off, a
    // daughter still appears but her children (cháu ngoại) are not followed.
    const followLine = (person: PersonNode, gen: number) =>
      gen === 0 || includeMaternal || person.gender !== 0

    const build = (person: PersonNode, gen: number): Slot => {
      const slot: Slot = { person, gen, x: 0, y: 0 }
      if (gen < maxGen && followLine(person, gen)) {
        const kids = childrenOf(person)
        if (kids.length > 0) slot.children = kids.map((k) => build(k, gen + 1))
      }
      return slot
    }

    // Leaves take cross-axis space in order; every parent sits at the midpoint
    // of their first and last child. The cross axis is vertical when the chart
    // flows left-to-right, horizontal when it flows top-to-bottom.
    let cursor = 0
    const assign = (slot: Slot): number => {
      let cross: number
      if (slot.children?.length) {
        const positions = slot.children.map(assign)
        cross = (positions[0]! + positions[positions.length - 1]!) / 2
      } else {
        const pitch = horizontal ? LEAF_PITCH : V_LEAF_PITCH
        cross = cursor + pitch / 2
        cursor += pitch
      }
      if (horizontal) {
        slot.x = slot.gen * COL_STEP + CARD_W / 2
        slot.y = cross
      } else {
        slot.x = cross
        slot.y = slot.gen * ROW_STEP + CARD_H / 2
      }
      return cross
    }

    const rootSlot = build(root, 0)
    assign(rootSlot)

    const flat: Slot[] = []
    const collect = (s: Slot) => {
      flat.push(s)
      s.children?.forEach(collect)
    }
    collect(rootSlot)

    const w = Math.max(...flat.map((s) => s.x + CARD_W / 2))
    const h = Math.max(...flat.map((s) => s.y + CARD_H / 2))
    return { slots: flat, treeW: w, treeH: h }
  }, [people, personId, maxGen, includeMaternal, orientation])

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
        <p>Following the line down…</p>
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
          {/* Connectors (under the cards): parent edge → bracket → child edge */}
          {slots
            .filter((s) => s.children?.length)
            .map((s, i) =>
              s.children!.map((c, j) => {
                const from =
                  orientation === 'horizontal'
                    ? { x: s.x + CARD_W / 2, y: s.y }
                    : { x: s.x, y: s.y + CARD_H / 2 }
                const to =
                  orientation === 'horizontal'
                    ? { x: c.x - CARD_W / 2, y: c.y }
                    : { x: c.x, y: c.y - CARD_H / 2 }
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

          {slots.map((s, i) => (
            <PersonCard
              key={`card-${i}`}
              slot={s}
              isRoot={s.gen === 0}
              nameFormat={nameFormat}
              onSelect={onPersonSelect}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
