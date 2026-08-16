'use client'

/**
 * A person's face, wherever the DOM needs one.
 *
 * Falls back to the sepia placeholder both when the person has no photo and
 * when the photo fails to load — a Media row whose file went missing off
 * disk still resolves to a handle, and an ancestor rendered as a broken-image
 * icon reads as a bug rather than as "no picture yet".
 *
 * The thumbnail is requested at twice the drawn size so it stays sharp on a
 * retina screen; Gramps renders whatever size is asked for.
 */

import * as React from 'react'
import { cn } from '@/lib/utils'
import { mediaApi } from '@/lib/api/media'
import {
  PORTRAIT_PLACEHOLDER,
  personPortrait,
  type PortraitSource,
} from '@/lib/people/portrait'

export function PersonPortrait({
  person,
  size = 96,
  alt = '',
  className,
}: {
  person: PortraitSource | null | undefined
  /** Drawn width and height in px; the image is square and cover-cropped. */
  size?: number
  alt?: string
  className?: string
}) {
  const portrait = personPortrait(person)
  const [failed, setFailed] = React.useState(false)

  // A different person (or a newly chosen portrait) deserves a fresh attempt.
  React.useEffect(() => setFailed(false), [portrait?.handle])

  const src =
    portrait && !failed
      ? mediaApi.getMediaThumbnailUrl(portrait.handle, size * 2, portrait.rect)
      : PORTRAIT_PLACEHOLDER

  return (
    /* eslint-disable-next-line @next/next/no-img-element -- authenticated API thumbnail */
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={cn('rounded-full border bg-muted object-cover', className)}
      style={{ width: size, height: size }}
    />
  )
}
