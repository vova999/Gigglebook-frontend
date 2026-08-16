'use client'

import { useState } from 'react'
import { PersonNode } from '../base/types'
import { GENDER_COLOR as genderColor, ROOT_RING as rootRing } from '../base/palette'
import { getPersonName, getBirthDate, getDeathDate, getPersonImageUrl } from '../utils/tree-builder'
import { PORTRAIT_PLACEHOLDER } from '@/lib/people/portrait'

// Card + spacing constants shared by the pedigree charts (ancestors,
// descendants). Internal px units — D3 zoom scales them on screen.
export const CARD_W = 220
export const CARD_H = 64
export const PH_W = 184 // placeholder card ("+ Add father/mother")
export const PH_H = 42

// Horizontal (left-to-right) layout: columns per generation.
export const COL_STEP = CARD_W + 72 // left-to-left distance between generation columns
export const LEAF_PITCH = CARD_H + 20 // vertical pitch of a known leaf card
export const PH_PITCH = PH_H + 12 // vertical pitch of a placeholder card

// Vertical (top-to-bottom) layout: rows per generation.
export const ROW_STEP = CARD_H + 64 // top-to-top distance between generation rows
export const V_LEAF_PITCH = CARD_W + 24 // horizontal pitch of a known leaf card
export const V_PH_PITCH = PH_W + 16 // horizontal pitch of a placeholder card

// Same MyHeritage-style palette as the family view — defined once in
// ../base/palette and re-exported here, where the charts already look.
export { GENDER_COLOR, CONNECTOR, ROOT_RING } from '../base/palette'

export type PedigreeOrientation = 'horizontal' | 'vertical'

export interface PedigreeSlot {
  person?: PersonNode // undefined → placeholder
  gen: number
  x: number // card centre
  y: number // card centre
}

export const slotW = (s: PedigreeSlot) => (s.person ? CARD_W : PH_W)
export const slotH = (s: PedigreeSlot) => (s.person ? CARD_H : PH_H)

export function PersonCard({
  slot,
  isRoot,
  nameFormat,
  onSelect,
}: {
  slot: PedigreeSlot
  isRoot: boolean
  nameFormat: 'surname-first' | 'given-first'
  onSelect: (personId: string) => void
}) {
  const person = slot.person!
  const x = slot.x - CARD_W / 2
  const y = slot.y - CARD_H / 2
  const gender = genderColor(person.gender)
  const name = getPersonName(person, nameFormat)
  const birth = getBirthDate(person)
  const death = getDeathDate(person)
  const dates = death ? `${birth ?? '…'} – ${death}` : birth ? `Born ${birth}` : ''
  const living = !death
  const photoCx = x + 34
  const photoCy = slot.y
  const photoR = 22
  const photo = getPersonImageUrl(person, 96)
  const clipId = `pedigree-portrait-${person.handle}-${Math.round(slot.x)}-${Math.round(slot.y)}`

  return (
    <g style={{ cursor: 'pointer' }} onClick={() => person.gramps_id && onSelect(person.gramps_id)}>
      {isRoot && (
        <rect
          x={x - 4}
          y={y - 4}
          width={CARD_W + 8}
          height={CARD_H + 8}
          rx={(CARD_H + 8) / 2}
          fill="none"
          stroke={rootRing(person.gender)}
          strokeWidth={2.5}
        />
      )}
      <rect
        x={x}
        y={y}
        width={CARD_W}
        height={CARD_H}
        rx={CARD_H / 2}
        fill="#fff"
        stroke={gender}
        strokeWidth={2}
        style={{ filter: 'drop-shadow(0 2px 5px rgba(58,48,36,0.10))' }}
      >
        <title>{name}</title>
      </rect>

      {/* Portrait clipped to a circle, with gender ring. Their real photo
          when they have one — the card drew the placeholder for everybody
          before, so setting a portrait changed nothing anyone could see.
          A Gramps thumbnail is not square (it fits the longest side), so the
          real photo fills the circle from its centre; the placeholder keeps
          its own framing, which is drawn head-up. */}
      <clipPath id={clipId}>
        <circle cx={photoCx} cy={photoCy} r={photoR} />
      </clipPath>
      {photo ? (
        <image
          href={photo}
          x={photoCx - photoR}
          y={photoCy - photoR}
          width={photoR * 2}
          height={photoR * 2}
          clipPath={`url(#${clipId})`}
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <image
          href={PORTRAIT_PLACEHOLDER}
          x={photoCx - photoR}
          y={photoCy - photoR * 1.05}
          width={photoR * 2}
          clipPath={`url(#${clipId})`}
          preserveAspectRatio="xMidYMin slice"
        />
      )}
      <circle cx={photoCx} cy={photoCy} r={photoR} fill="none" stroke={gender} strokeWidth={1.5} />
      {living && (
        <circle
          cx={photoCx + photoR * 0.72}
          cy={photoCy + photoR * 0.72}
          r={4}
          fill="#3c6b53"
          stroke="#fff"
          strokeWidth={1.5}
        />
      )}

      <text
        x={x + 66}
        y={dates ? slot.y - 4 : slot.y + 4}
        fontFamily="'Inter', sans-serif"
        fontSize={13}
        fontWeight={600}
        fill="#1f1a12"
        style={{ pointerEvents: 'none' }}
      >
        {name.length > 22 ? name.slice(0, 21) + '…' : name}
      </text>
      {dates && (
        <text
          x={x + 66}
          y={slot.y + 14}
          fontFamily="'Inter', sans-serif"
          fontSize={11}
          fill="#8a7a5a"
          style={{ pointerEvents: 'none' }}
        >
          {dates}
        </text>
      )}
    </g>
  )
}

export function PlaceholderCard({
  slot,
  label,
  onClick,
}: {
  slot: PedigreeSlot
  label: string
  /** Present for keepers and editors — the card becomes an add button. */
  onClick?: () => void
}) {
  const [hover, setHover] = useState(false)
  const lit = hover && !!onClick
  const x = slot.x - PH_W / 2
  const y = slot.y - PH_H / 2
  return (
    <g
      style={onClick ? { cursor: 'pointer' } : undefined}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <rect
        x={x}
        y={y}
        width={PH_W}
        height={PH_H}
        rx={PH_H / 2}
        fill={lit ? '#fff' : 'rgba(255,255,255,0.6)'}
        stroke={lit ? '#8a7a5a' : '#c4baa6'}
        strokeWidth={1.2}
        strokeDasharray="5,4"
      />
      <text
        x={slot.x}
        y={slot.y + 4}
        textAnchor="middle"
        fontFamily="'Inter', sans-serif"
        fontSize={12}
        fill={lit ? '#5f5340' : '#8a7a5a'}
        style={{ pointerEvents: 'none' }}
      >
        {label}
      </text>
    </g>
  )
}

// Orthogonal bracket between a child-edge and a parent-edge, for either
// orientation. `from`/`to` are the two card-edge points. `elbow` is the
// main-axis coordinate where the fork turns: every arm of one fork must
// share it — deriving it per-arm from the target's own edge bends a mixed
// person/placeholder pair into a zigzag, because the two cards are different
// sizes. Callers pass the midpoint of the gutter between the generations;
// without it the bracket falls back to the midpoint of its own two ends.
export function bracketPath(
  orientation: PedigreeOrientation,
  from: { x: number; y: number },
  to: { x: number; y: number },
  elbow?: number
): string {
  if (orientation === 'horizontal') {
    const midX = elbow ?? (from.x + to.x) / 2
    return `M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`
  }
  const midY = elbow ?? (from.y + to.y) / 2
  return `M ${from.x} ${from.y} L ${from.x} ${midY} L ${to.x} ${midY} L ${to.x} ${to.y}`
}
