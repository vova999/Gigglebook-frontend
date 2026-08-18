'use client'

/**
 * A member's face, wherever they appear.
 *
 * Their own upload first — it is what they chose to be seen as here. Failing
 * that, the photograph the family tree already holds of them, which every
 * member who has claimed their place in the gia phả has, at no upload and
 * with the tree's own crop applied (a group shot is cropped to THEM). Only
 * when neither exists does the circle fall back to their initial.
 *
 * The point is that a post should be visibly written by somebody real. A
 * uniform gradient blob above every name is what makes a feed read as
 * fabricated even when the posts behind it are genuine.
 */

import type { CSSProperties } from 'react'
import { useHousePortraits } from '@/hooks/use-merged-feed'
import { useHousePortraitUrl } from '@/hooks/use-house-portrait'
import { GradientAvatar } from './primitives'
import type { SocialProfile } from '@/types/social'

export function MemberFace({
  profile,
  houseId,
  size = 32,
  seed,
  style,
}: {
  profile: SocialProfile
  /** The house the post came from — whose tree holds the photograph. */
  houseId?: string
  size?: number
  /** Overrides the name-derived colour (threaded replies vary by position). */
  seed?: number
  style?: CSSProperties
}) {
  const portraitOf = useHousePortraits(houseId)
  const portrait = profile.avatarUrl ? null : portraitOf(profile.personHandle)
  // Ask for a generous thumbnail: these circles are small, but they are also
  // drawn on retina screens, and a soft face reads as a stock placeholder.
  const treeFace = useHousePortraitUrl(portrait, houseId, size * 3)

  return (
    <GradientAvatar
      size={size}
      mine={profile.isMe}
      seed={seed}
      name={profile.displayName}
      src={profile.avatarUrl ?? treeFace}
      style={style}
    />
  )
}
