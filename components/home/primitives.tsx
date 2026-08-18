'use client'

/**
 * Living Home primitives, transcribed from the design bundle's Shared.jsx
 * (design vars mapped to the repo's --vf-* tokens).
 */

import { useState, type CSSProperties, type ReactNode } from 'react'
import { mediaUrl } from '@/lib/api/social/media-url'
import { avatarInitial, avatarSeed } from '@/lib/identity/avatar'
import type { PhotoTone } from '@/types/social'

/** Tiny jade "alive" dot with a soft ring. */
export function AliveDot({ size = 6 }: { size?: number }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'var(--jade-500)',
        boxShadow: '0 0 0 3px rgba(60, 107, 83, 0.16)',
        flex: '0 0 auto',
      }}
    />
  )
}

/** Editorial section header: "I · Remembrance approaching". */
export function SectionMark({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <div className="vf-section-mark" style={color ? { color } : undefined}>
      {children}
    </div>
  )
}

/** The two avatar gradients from the design (mine = jade, others = warm). */
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #d6a36b, #8a4a2a)',
  'linear-gradient(135deg, #c98a52, #3a2418)',
  'linear-gradient(135deg, #8a4a2a, #3a2418)',
  'linear-gradient(135deg, #7a8e64, #3c5036)',
]
const MINE_GRADIENT = 'linear-gradient(135deg, #a8b88a, #3c5036)'

export function GradientAvatar({
  size = 32,
  mine = false,
  seed,
  name,
  src,
  style,
}: {
  size?: number
  mine?: boolean
  /** Overrides the name-derived colour (threaded replies vary by position). */
  seed?: number
  /** Whose face this is — draws their initial when there is no photo. */
  name?: string | null
  /** The person's photo, if they have one. Root-relative or absolute. */
  src?: string | null
  style?: CSSProperties
}) {
  const [broken, setBroken] = useState(false)
  const background = mine
    ? MINE_GRADIENT
    : AVATAR_GRADIENTS[(seed ?? avatarSeed(name)) % AVATAR_GRADIENTS.length]
  // The gradient stays underneath, so a slow, missing or blocked photo
  // degrades to exactly the faceless look — never a broken-image glyph.
  const photo = broken ? undefined : mediaUrl(src)
  const initial = photo ? '' : avatarInitial(name)
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background,
        flex: '0 0 auto',
        display: 'inline-block',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          onError={() => setBroken(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : initial ? (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--vf-font-display)',
            fontWeight: 500,
            fontSize: Math.round(size * 0.44),
            lineHeight: 1,
            color: 'rgba(255, 250, 242, 0.94)',
            // The name sits beside the circle at these sizes; the letter is a
            // mark, not a label, so it must not be selectable or read out.
            userSelect: 'none',
          }}
        >
          {initial}
        </span>
      ) : null}
    </span>
  )
}

/** Polaroid-style portrait card. */
export function MiniPortrait({
  name,
  kin,
  years,
  alive,
  src,
  width = 150,
  rotate = 0,
  sepia = 0.18,
}: {
  name: string
  kin?: string
  years?: string
  alive?: boolean
  src?: string
  width?: number | string
  rotate?: number
  sepia?: number
}) {
  return (
    <div
      className="vf-polaroid"
      style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined, width }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src || '/vietfam/placeholder-portrait.svg'}
        alt=""
        style={{
          width: '100%',
          display: 'block',
          borderRadius: 2,
          filter: `sepia(${sepia}) saturate(0.9)`,
        }}
      />
      <div style={{ marginTop: 8 }}>
        <div
          style={{
            fontFamily: 'var(--vf-font-display)',
            fontWeight: 500,
            fontSize: 14,
            color: 'var(--vf-fg-1)',
            lineHeight: 1.15,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {name}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginTop: 2,
            gap: 6,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 10,
              color: 'var(--vf-fg-3)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {kin}
          </span>
          {years ? (
            <span
              className="vf-tnum"
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 9,
                color: alive ? 'var(--jade-500)' : 'var(--bronze-500)',
                whiteSpace: 'nowrap',
              }}
            >
              {years}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const PHOTO_PRESETS: Record<PhotoTone, string> = {
  warm: 'linear-gradient(135deg, #d6a36b 0%, #b86b4a 50%, #6b3a28 100%)',
  kitchen: 'linear-gradient(135deg, #e2b27a 0%, #c98a52 45%, #8a4a2a 100%)',
  garden: 'linear-gradient(135deg, #a8b88a 0%, #7a8e64 50%, #3c5036 100%)',
  sepia: 'linear-gradient(135deg, #c8b08a 0%, #9a7e58 50%, #4e3a26 100%)',
  market: 'linear-gradient(135deg, #d99560 0%, #a85838 55%, #5a2818 100%)',
  living: 'linear-gradient(135deg, #e6c89a 0%, #b6885a 50%, #6e4830 100%)',
}

/**
 * A "warm photograph" placeholder — gradient block with film grain and a
 * vignette (renders a real image when src is provided).
 */
export function PhotoBlock({
  tone = 'warm',
  width = '100%',
  height,
  ratio,
  rotate = 0,
  src,
  label,
}: {
  tone?: PhotoTone
  width?: number | string
  height?: number
  ratio?: string
  rotate?: number
  src?: string
  label?: string
}) {
  return (
    <div
      style={{
        width,
        height,
        aspectRatio: ratio,
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
        background: PHOTO_PRESETS[tone] || PHOTO_PRESETS.warm,
        borderRadius: 3,
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 14px 30px rgba(58, 48, 36, 0.14), 0 4px 8px rgba(58, 48, 36, 0.07)',
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : null}
      {/* film grain */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.18,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)',
          backgroundSize: '4px 4px',
          mixBlendMode: 'overlay',
        }}
      />
      {/* warm vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(58,48,36,0.32) 100%)',
        }}
      />
      {label ? (
        <div
          style={{
            position: 'absolute',
            left: 12,
            bottom: 10,
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            color: 'rgba(255,255,255,0.78)',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  )
}
