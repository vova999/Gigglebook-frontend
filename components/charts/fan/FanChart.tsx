'use client'

import { useEffect, useRef, useState } from 'react'
import { BaseChartProps, TreeNode } from '../base/types'
import { getTreePeople } from '@/lib/api/tree'
import { buildAncestorTree, getPersonByGrampsId } from '../utils/tree-builder'

// Number of ancestor generations (rings) the fan renders, including the root ring.
const MAX_FAN_GENERATIONS = 4

interface FanSegment {
  node: TreeNode
  generation: number
  startAngle: number
  endAngle: number
  innerRadius: number
  outerRadius: number
}

// Editorial ancestor fan chart — same information as the old ancestor tree,
// presented as a VietFam fan (bronze lineage rings, paper segments).
export function FanChart({ personId, onPersonSelect }: BaseChartProps) {
  const [root, setRoot] = useState<TreeNode | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const maxGen = MAX_FAN_GENERATIONS

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!personId) return
      setLoading(true)
      setError(null)
      try {
        const people = await getTreePeople(personId, maxGen, 1, 'en')
        if (people.length === 0) {
          if (!cancelled) setError('No data found for this person')
          return
        }
        const rootPerson = getPersonByGrampsId(people, personId)
        if (!rootPerson) {
          if (!cancelled) setError('Person not found')
          return
        }
        const tree = buildAncestorTree(people, rootPerson.handle, 0, maxGen, new Set(), '')
        if (!cancelled) setRoot(tree)
      } catch (err) {
        console.error('Error loading fan chart data:', err)
        if (!cancelled) setError('Failed to load fan chart')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personId, maxGen])

  if (loading) {
    return (
      <div
        className="flex h-full items-center justify-center"
        style={{ color: 'var(--bronze-500)', fontFamily: 'var(--vf-font-mono)', fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase' }}
      >
        <p>Drawing the generations…</p>
      </div>
    )
  }

  if (error || !root) {
    return (
      <div className="flex h-full items-center justify-center" style={{ color: 'var(--lacquer-600)' }}>
        <p>{error || 'No data'}</p>
      </div>
    )
  }

  // ----- Build fan segments by recursing over ancestor (parent) nodes -----
  const RING = 78
  const INNER0 = 62
  const segments: FanSegment[] = []

  const buildFan = (node: TreeNode | null, startAngle: number, endAngle: number, gen: number) => {
    if (!node || gen > maxGen) return
    const outer = INNER0 + gen * RING
    segments.push({
      node,
      generation: gen,
      startAngle,
      endAngle,
      innerRadius: outer - RING + 8,
      outerRadius: outer,
    })
    const parents = node.children || []
    if (parents.length && gen < maxGen) {
      const mid = (startAngle + endAngle) / 2
      // father (index 0) on the left half, mother (index 1) on the right half
      if (parents[0]) buildFan(parents[0], startAngle, mid, gen + 1)
      if (parents[1]) buildFan(parents[1], mid, endAngle, gen + 1)
    }
  }
  // open the fan upward (angles from -PI to 0)
  if (root.children?.length) {
    const mid = -Math.PI / 2
    if (root.children[0]) buildFan(root.children[0], -Math.PI, mid, 1)
    if (root.children[1]) buildFan(root.children[1], mid, 0, 1)
  }

  const maxRadius = INNER0 + maxGen * RING
  const W = maxRadius * 2 + 80
  const H = maxRadius + 130
  const CX = W / 2
  const CY = H - 70

  const polar = (angle: number, radius: number) => ({
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  })

  const describeArc = (s: number, e: number, ri: number, ro: number) => {
    const a = polar(s, ri)
    const b = polar(s, ro)
    const c = polar(e, ro)
    const d = polar(e, ri)
    const large = e - s > Math.PI ? 1 : 0
    return `M ${a.x} ${a.y} L ${b.x} ${b.y} A ${ro} ${ro} 0 ${large} 1 ${c.x} ${c.y} L ${d.x} ${d.y} A ${ri} ${ri} 0 ${large} 0 ${a.x} ${a.y}`
  }

  // Segment fill grades from warm paper (near) to deeper bronze (far back)
  const fillFor = (gen: number) => {
    const tints = ['#f6efe2', '#efe4cd', '#e9dcc0', '#e2d2b0', '#dbc8a2', '#d4bf95', '#cbb589']
    return tints[Math.min(gen, tints.length - 1)]
  }

  return (
    <div ref={wrapRef} className="flex h-full w-full items-center justify-center" style={{ padding: 24, boxSizing: 'border-box' }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '100%', maxHeight: '100%' }}>
        {/* faint lineage rings */}
        {Array.from({ length: maxGen }).map((_, i) => {
          const r = INNER0 + (i + 1) * RING
          const a = polar(-Math.PI, r)
          const b = polar(0, r)
          return (
            <path
              key={`ring-${i}`}
              d={`M ${a.x} ${a.y} A ${r} ${r} 0 0 1 ${b.x} ${b.y}`}
              fill="none"
              stroke="rgba(58,48,36,0.10)"
              strokeWidth={1}
            />
          )
        })}

        {/* ancestor segments */}
        {segments.map((seg, i) => {
          const midAngle = (seg.startAngle + seg.endAngle) / 2
          const midRadius = (seg.innerRadius + seg.outerRadius) / 2
          const label = polar(midAngle, midRadius)
          let rot = (midAngle * 180) / Math.PI + 90
          if (rot > 90) rot -= 180
          if (rot < -90) rot += 180
          const display = seg.node.name.split(', ').reverse().join(' ')
          const span = seg.endAngle - seg.startAngle
          // only label segments wide enough to read
          const showLabel = span * midRadius > 26
          return (
            <g key={`seg-${i}`} style={{ cursor: 'pointer' }} onClick={() => seg.node.gramps_id && onPersonSelect(seg.node.gramps_id)}>
              <path
                d={describeArc(seg.startAngle, seg.endAngle, seg.innerRadius, seg.outerRadius)}
                fill={fillFor(seg.generation)}
                stroke="rgba(58,48,36,0.16)"
                strokeWidth={1}
              >
                <title>{display}</title>
              </path>
              {showLabel && (
                <text
                  x={label.x}
                  y={label.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${rot} ${label.x} ${label.y})`}
                  style={{ pointerEvents: 'none' }}
                  fontFamily="'Cormorant Garamond', Georgia, serif"
                  fontSize={seg.generation <= 2 ? 14 : 12}
                  fontWeight={600}
                  fill="#3a3024"
                >
                  {display.length > 18 ? display.slice(0, 17) + '…' : display}
                </text>
              )}
            </g>
          )
        })}

        {/* root person */}
        <circle
          cx={CX}
          cy={CY}
          r={INNER0 - 6}
          fill="#b23a2a"
          stroke="#fff"
          strokeWidth={2}
          style={{ cursor: 'pointer' }}
          onClick={() => root.gramps_id && onPersonSelect(root.gramps_id)}
        />
        <text x={CX} y={CY - 6} textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize={17} fontWeight={600} fill="#fff" style={{ pointerEvents: 'none' }}>
          {root.name.split(', ').reverse().join(' ').slice(0, 16)}
        </text>
        {(root.birth || root.death) && (
          <text x={CX} y={CY + 13} textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize={10} fill="rgba(255,255,255,0.85)" style={{ pointerEvents: 'none' }}>
            {[root.birth, root.death].filter(Boolean).join(' – ')}
          </text>
        )}
      </svg>
    </div>
  )
}
