/**
 * The house's shared appearance — today, the cover photo on the family
 * page. Read and written with the HOUSE'S OWN token (any member may read;
 * the backend lets only a keeper write), so visiting a family shows its
 * face without touching the active context.
 *
 * The stored url is a root-relative pointer into the social service's
 * media store ("/media/<uuid>.jpg"), served statically without a token —
 * a cover never rots the way jwt-signed Gramps image urls do. Render it
 * through mediaUrl() to prefix the social host.
 */

import type { HouseSession } from '@/lib/auth/sessions'
import { houseSocialFetch } from './house-feed'

export interface HouseSettings {
  coverUrl: string | null
}

export async function getHouseSettings(house: HouseSession): Promise<HouseSettings> {
  return houseSocialFetch<HouseSettings>(house, '/v1/house')
}

/** Upload a photo with this house's token; returns its "/media/…" path. */
export async function uploadHouseCover(house: HouseSession, file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  const media = await houseSocialFetch<{ id: string; url: string }>(house, '/v1/media', {
    method: 'POST',
    body: form,
  })
  return media.url
}

export async function setHouseCover(
  house: HouseSession,
  url: string | null
): Promise<HouseSettings> {
  return houseSocialFetch<HouseSettings>(house, '/v1/house/cover', {
    method: 'PUT',
    body: JSON.stringify({ url }),
  })
}
