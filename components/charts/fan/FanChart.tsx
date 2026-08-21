'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import { BaseChartProps, PersonNode } from '../base/types'
import { ROOT_RING } from '../base/palette'
import { getTreePeople } from '@/lib/api/tree'
import { getPersonName, getPersonImageUrl } from '../utils/tree-builder'
import { relativeKin, relativeLabel } from '@/lib/tree/add-relative'
import { t } from '@/lib/i18n'

// Default number of ancestor generations (rings) the fan renders beyond the root.
const DEFAULT_FAN_GENERATIONS = 4

const RING = 96 // radial depth of one generation ring
const RING_GAP = 3 // breathing room between rings
const INNER0 = 84 // root disc radius

// The fan opens wider than a half-disc (MyHeritage-style), centred on top.
const SPREAD = (Math.PI * 220) / 180
const START = -Math.PI / 2 - SPREAD / 2
const END = -Math.PI / 2 + SPREAD / 2

// Rings 1–3 curve their labels along the arc; further out the wedges are too
// narrow, so labels turn radial (pointing at the centre).
const CURVED_MAX_GEN = 3

interface FanSlot {
  person?: PersonNode // undefined → empty "+" wedge
  role: 'father' | 'mother'
  gen: number
  startAngle: number
  endAngle: number
  /**
   * For empty wedges: the person whose parent slot this is — the anchor an
   * add starts from. Only set when the slot is genuinely empty in the record
   * AND the child is a known person; deeper empty wedges stay quiet until the
   * generations between are filled in.
   */
  childOf?: PersonNode
}

// Branch-coded rims in the VietFam palette: the paternal half runs through
// teal→jade, the maternal half through lacquer→bronze.
const rimHue = (midAngle: number): string => {
  const t = (midAngle - START) / SPREAD // 0 (far left) … 1 (far right)
  if (t <= 0.5) {
    const u = t / 0.5
    return `hsl(${Math.round(186 - 36 * u)}, 30%, 44%)` // teal → jade
  }
  const u = (t - 0.5) / 0.5
  return `hsl(${Math.round(8 + 30 * u)}, 52%, ${Math.round(46 + 10 * u)}%)` // lacquer → bronze
}
const rimFill = (midAngle: number): string => {
  const t = (midAngle - START) / SPREAD
  const h = t <= 0.5 ? Math.round(186 - 36 * (t / 0.5)) : Math.round(8 + 30 * ((t - 0.5) / 0.5))
  return `hsl(${h}, 30%, 97.5%)`
}

const yearOf = (d?: { date?: string; year?: number }): string | undefined =>
  d?.year?.toString() ?? d?.date?.match(/\d{4}/)?.[0]

// Show exactly the dates we have — never infer a state from missing data.
const datesLine = (birth?: string, death?: string): string => {
  if (birth && death) return `${birth} – ${death}`
  if (death) return t('Died {date}', { date: death })
  if (birth) return t('Born {date}', { date: birth })
  return ''
}

// Editorial ancestor fan — the complete fan is always drawn: known ancestors
// get branch-coded segments, unrecorded slots stay as quiet "+" wedges, so
// gaps in the record are visible at a glance. Pan with drag, zoom with
// scroll; the initial view frames the known ancestors, not the empty slots.
export function FanChart({
  personId,
  onPersonSelect,
  settings,
  canEdit = false,
  onAddRelative,
}: BaseChartProps) {
  const [people, setPeople] = useState<PersonNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Index of the empty wedge under the pointer, for the hover affordance.
  const [hotSlot, setHotSlot] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const gRef = useRef<SVGGElement>(null)

  const maxGen = Math.min(Math.max(settings?.fanGenerations ?? DEFAULT_FAN_GENERATIONS, 2), 5)
  const nameFormat = settings?.nameDisplayFormat ?? 'surname-first'

  // ----- Geometry (internal chart units; D3 zoom scales them on screen) -----
  const maxRadius = INNER0 + maxGen * RING
  const CX = maxRadius + 40
  const CY = maxRadius + 40
  // The 220° fan leaves the area straight below the root disc open, so the
  // wordmark tucks in right under the centre circle.
  const logoY = CY + INNER0 + 30

  const polar = (angle: number, radius: number) => ({
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  })

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const data = await getTreePeople(personId, maxGen, 1, 'en')
        if (data.length === 0) {
          if (!cancelled) setError(t('No data found for this person'))
          return
        }
        if (!cancelled) setPeople(data)
      } catch (err) {
        console.error('Error loading fan chart data:', err)
        if (!cancelled) setError(t('Failed to load fan chart'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [personId, maxGen])

  // ----- Build the complete binary fan (empty slots included) ---------------
  const { root, slots } = useMemo(() => {
    const empty = { root: undefined as PersonNode | undefined, slots: [] as FanSlot[] }
    if (people.length === 0) return empty
    const rootPerson = people.find((p) => p.gramps_id === personId)
    if (!rootPerson) return empty

    const byHandle = new Map(people.map((p) => [p.handle, p]))
    const resolve = (ref: unknown): PersonNode | undefined => {
      if (!ref || typeof ref !== 'string') return undefined
      return byHandle.get(ref) ?? people.find((p) => p.gramps_id === ref)
    }
    // Gramps writes an absent parent as "" rather than null. A parent who is
    // recorded but fell outside the fetch window must not offer an add —
    // "adding" them would create a second parent family.
    const recorded = (ref: unknown): boolean => typeof ref === 'string' && ref.trim() !== ''
    const parentsOf = (person?: PersonNode) => {
      const pf = person?.extended?.primary_parent_family as
        | { father?: string; mother?: string; father_handle?: string; mother_handle?: string }
        | undefined
      const fatherRef = pf?.father ?? pf?.father_handle
      const motherRef = pf?.mother ?? pf?.mother_handle
      return {
        father: resolve(fatherRef),
        mother: resolve(motherRef),
        fatherAddable: person !== undefined && !recorded(fatherRef),
        motherAddable: person !== undefined && !recorded(motherRef),
      }
    }

    const out: FanSlot[] = []
    const add = (
      person: PersonNode | undefined,
      role: FanSlot['role'],
      startAngle: number,
      endAngle: number,
      gen: number,
      childOf?: PersonNode
    ) => {
      out.push({ person, role, gen, startAngle, endAngle, childOf: person ? undefined : childOf })
      if (gen < maxGen) {
        const { father, mother, fatherAddable, motherAddable } = parentsOf(person)
        const mid = (startAngle + endAngle) / 2
        add(father, 'father', startAngle, mid, gen + 1, fatherAddable ? person : undefined)
        add(mother, 'mother', mid, endAngle, gen + 1, motherAddable ? person : undefined)
      }
    }
    const { father, mother, fatherAddable, motherAddable } = parentsOf(rootPerson)
    add(father, 'father', START, -Math.PI / 2, 1, fatherAddable ? rootPerson : undefined)
    add(mother, 'mother', -Math.PI / 2, END, 1, motherAddable ? rootPerson : undefined)
    return { root: rootPerson, slots: out }
  }, [people, personId, maxGen])

  // ----- Pan / zoom; the initial fit frames KNOWN ancestors only -------------
  useEffect(() => {
    if (!svgRef.current || !gRef.current || !containerRef.current || !root) return
    const svg = d3.select(svgRef.current)
    const g = d3.select(gRef.current)
    const { width, height } = containerRef.current.getBoundingClientRect()

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 3])
      // Let a click wobble a few px without being swallowed as a pan.
      .clickDistance(8)
      .on('zoom', (event) => g.attr('transform', event.transform.toString()))
    svg.call(zoom)

    // Bounding box of the root disc + every KNOWN wedge ("+" slots excluded,
    // they shouldn't push the camera out).
    let minX = CX - INNER0
    let maxX = CX + INNER0
    let minY = CY - INNER0
    let maxY = CY + INNER0
    slots
      .filter((s) => s.person)
      .forEach((s) => {
        const ro = INNER0 + s.gen * RING
        const ri = ro - RING + RING_GAP
        for (let k = 0; k <= 6; k++) {
          const a = s.startAngle + ((s.endAngle - s.startAngle) * k) / 6
          for (const r of [ri, ro]) {
            const p = polar(a, r)
            minX = Math.min(minX, p.x)
            maxX = Math.max(maxX, p.x)
            minY = Math.min(minY, p.y)
            maxY = Math.max(maxY, p.y)
          }
        }
      })

    const bw = maxX - minX + 90
    const bh = maxY - minY + 90
    const scale = Math.min(width / bw, height / bh, 1.4)
    svg.call(
      zoom.transform,
      d3.zoomIdentity
        .translate(width / 2 - ((minX + maxX) / 2) * scale, height / 2 - ((minY + maxY) / 2) * scale)
        .scale(scale)
    )
    return () => {
      svg.on('.zoom', null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, root, maxGen])

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{ color: 'var(--bronze-500)', fontFamily: 'var(--vf-font-mono)', fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase' }}
      >
        <p>{t('Drawing the generations…')}</p>
      </div>
    )
  }

  if (error || !root) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: 'var(--lacquer-600)' }}>
        <p>{error || t('No data')}</p>
      </div>
    )
  }

  const describeArc = (s: number, e: number, ri: number, ro: number) => {
    const a = polar(s, ri)
    const b = polar(s, ro)
    const c = polar(e, ro)
    const d = polar(e, ri)
    const large = e - s > Math.PI ? 1 : 0
    return `M ${a.x} ${a.y} L ${b.x} ${b.y} A ${ro} ${ro} 0 ${large} 1 ${c.x} ${c.y} L ${d.x} ${d.y} A ${ri} ${ri} 0 ${large} 0 ${a.x} ${a.y}`
  }
  const describeRim = (s: number, e: number, r: number) => {
    const a = polar(s, r)
    const b = polar(e, r)
    const large = e - s > Math.PI ? 1 : 0
    return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`
  }

  // Radial label rotation: text runs along the radius, flipped on the left
  // half so it never reads upside-down.
  const radialRot = (midAngle: number) => {
    let rot = (midAngle * 180) / Math.PI
    while (rot < -90) rot += 180
    while (rot > 90) rot -= 180
    return rot
  }

  const rootName = getPersonName(root, nameFormat)
  const rootDates = datesLine(yearOf(root.profile?.birth), yearOf(root.profile?.death))
  const rootPhoto = getPersonImageUrl(root, 96)

  // The add form says "with Thanh Trinh" rather than "Family 2".
  const nameOf = (handle: string): string => {
    const known = people.find((p) => p.handle === handle)
    return known ? getPersonName(known, nameFormat).replace(/,\s*/g, ' ') : ''
  }

  return (
    <div ref={containerRef} className="h-full w-full" style={{ cursor: 'grab' }}>
      <svg ref={svgRef} width="100%" height="100%">
        <g ref={gRef}>
          {slots.map((seg, i) => {
            const ro = INNER0 + seg.gen * RING
            const ri = ro - RING + RING_GAP
            const midAngle = (seg.startAngle + seg.endAngle) / 2
            const midRadius = (ri + ro) / 2
            const label = polar(midAngle, midRadius)
            const span = seg.endAngle - seg.startAngle

            if (!seg.person) {
              const addable = canEdit && onAddRelative && seg.childOf
              const hot = addable && hotSlot === i
              return (
                <g
                  key={`slot-${i}`}
                  style={addable ? { cursor: 'pointer' } : undefined}
                  onClick={
                    addable ? () => onAddRelative!(seg.childOf!, seg.role, nameOf) : undefined
                  }
                  onMouseEnter={addable ? () => setHotSlot(i) : undefined}
                  onMouseLeave={addable ? () => setHotSlot(null) : undefined}
                >
                  <path
                    d={describeArc(seg.startAngle, seg.endAngle, ri, ro)}
                    fill={hot ? '#f1ece1' : '#f8f6f1'}
                    stroke={hot ? 'rgba(58,48,36,0.22)' : 'rgba(58,48,36,0.10)'}
                    strokeWidth={1}
                  >
                    <title>
                      {addable
                        ? relativeLabel(seg.role)
                        : t('No {kin} recorded', { kin: relativeKin(seg.role) })}
                    </title>
                  </path>
                  <text
                    x={label.x}
                    y={label.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontFamily="'Inter', sans-serif"
                    fontSize={15}
                    fill={hot ? '#8a7a5a' : '#b8a684'}
                    style={{ pointerEvents: 'none' }}
                  >
                    +
                  </text>
                </g>
              )
            }

            const person = seg.person
            const name = getPersonName(person, nameFormat)
            const dates = datesLine(yearOf(person.profile?.birth), yearOf(person.profile?.death))
            const curved = seg.gen <= CURVED_MAX_GEN
            const showLabel = span * midRadius > 30
            const nameFs = seg.gen <= 2 ? 12.5 : 11
            // truncate to what fits: arc length when curved, ring depth when radial
            const maxChars = curved
              ? Math.max(6, Math.floor((span * midRadius) / (nameFs * 0.58)))
              : 18
            const display = name.length > maxChars ? name.slice(0, maxChars - 1) + '…' : name

            return (
              <g
                key={`slot-${i}`}
                style={{ cursor: 'pointer' }}
                onClick={() => person.gramps_id && onPersonSelect(person.gramps_id)}
              >
                <path
                  d={describeArc(seg.startAngle, seg.endAngle, ri, ro)}
                  fill={rimFill(midAngle)}
                  stroke="rgba(58,48,36,0.14)"
                  strokeWidth={1}
                >
                  <title>{`${name}${dates ? ` · ${dates}` : ''}`}</title>
                </path>
                {/* branch-coded rim along the outer edge */}
                <path
                  d={describeRim(seg.startAngle, seg.endAngle, ro - 2)}
                  fill="none"
                  stroke={rimHue(midAngle)}
                  strokeWidth={3.5}
                />
                {showLabel && curved && (
                  <>
                    <defs>
                      <path id={`fan-name-arc-${i}`} d={describeRim(seg.startAngle, seg.endAngle, midRadius + (dates ? 2 : -4))} />
                      {dates && <path id={`fan-date-arc-${i}`} d={describeRim(seg.startAngle, seg.endAngle, midRadius - 15)} />}
                    </defs>
                    <text fontFamily="'Inter', sans-serif" fontSize={nameFs} fontWeight={600} fill="#3a3024" style={{ pointerEvents: 'none' }}>
                      <textPath href={`#fan-name-arc-${i}`} startOffset="50%" textAnchor="middle">
                        {display}
                      </textPath>
                    </text>
                    {dates && (
                      <text fontFamily="'Inter', sans-serif" fontSize={9.5} fill="#8a7a5a" style={{ pointerEvents: 'none' }}>
                        <textPath href={`#fan-date-arc-${i}`} startOffset="50%" textAnchor="middle">
                          {dates}
                        </textPath>
                      </text>
                    )}
                  </>
                )}
                {showLabel && !curved && (
                  <text
                    x={label.x}
                    y={label.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${radialRot(midAngle)} ${label.x} ${label.y})`}
                    style={{ pointerEvents: 'none' }}
                  >
                    <tspan x={label.x} dy={dates ? -7 : 0} fontFamily="'Inter', sans-serif" fontSize={nameFs} fontWeight={600} fill="#3a3024">
                      {display}
                    </tspan>
                    {dates && (
                      <tspan x={label.x} dy={14} fontFamily="'Inter', sans-serif" fontSize={9.5} fill="#8a7a5a">
                        {dates}
                      </tspan>
                    )}
                  </text>
                )}
              </g>
            )
          })}

          {/* root person — white disc with portrait, name and dates */}
          <g style={{ cursor: 'pointer' }} onClick={() => root.gramps_id && onPersonSelect(root.gramps_id)}>
            <circle
              cx={CX}
              cy={CY}
              r={INNER0 - 4}
              fill="#fff"
              stroke="rgba(58,48,36,0.16)"
              strokeWidth={1}
              style={{ filter: 'drop-shadow(0 4px 10px rgba(58,48,36,0.12))' }}
            />
            <clipPath id="fan-root-portrait">
              <circle cx={CX} cy={CY - 32} r={24} />
            </clipPath>
            {/* The root's own photo when they have one. A Gramps thumbnail
                is not square, so it fills the circle from its centre; the
                placeholder keeps its own head-up framing. */}
            {rootPhoto ? (
              <image
                href={rootPhoto}
                x={CX - 24}
                y={CY - 32 - 24}
                width={48}
                height={48}
                clipPath="url(#fan-root-portrait)"
                preserveAspectRatio="xMidYMid slice"
              />
            ) : (
              <image
                href="/vietfam/placeholder-portrait.svg"
                x={CX - 24}
                y={CY - 32 - 25}
                width={48}
                clipPath="url(#fan-root-portrait)"
                preserveAspectRatio="xMidYMin slice"
              />
            )}
            {/* The root's portrait ring carries their gender, like the ring
                around the root card in every other view. */}
            <circle
              cx={CX}
              cy={CY - 32}
              r={24}
              fill="none"
              stroke={ROOT_RING(root.gender)}
              strokeWidth={1.5}
            />
            <text
              x={CX}
              y={CY + 10}
              textAnchor="middle"
              fontFamily="'Inter', sans-serif"
              fontSize={13}
              fontWeight={600}
              fill="#1f1a12"
              style={{ pointerEvents: 'none' }}
            >
              {rootName.length > 24 ? rootName.slice(0, 23) + '…' : rootName}
            </text>
            {rootDates && (
              <text
                x={CX}
                y={CY + 28}
                textAnchor="middle"
                fontFamily="'Inter', sans-serif"
                fontSize={10.5}
                fill="#8a7a5a"
                style={{ pointerEvents: 'none' }}
              >
                {rootDates}
              </text>
            )}
          </g>

          {/* wordmark right beneath the fan */}
          <g style={{ pointerEvents: 'none' }}>
            <image href="/vietfam/logomark.svg" x={CX - 48} y={logoY - 16} width={20} height={20} />
            <text
              x={CX - 22}
              y={logoY}
              fontFamily="'Cormorant Garamond', Georgia, serif"
              fontSize={20}
              fontWeight={500}
              fill="#3a3024"
            >
              VietFam
            </text>
            <text
              x={CX}
              y={logoY + 18}
              textAnchor="middle"
              fontFamily="'JetBrains Mono', monospace"
              fontSize={8.5}
              letterSpacing="0.16em"
              fill="#9c7a3e"
            >
              {t('GIA PHẢ · HELD IN REMEMBRANCE · MMXXVI')}
            </text>
          </g>
        </g>
      </svg>
    </div>
  )
}
