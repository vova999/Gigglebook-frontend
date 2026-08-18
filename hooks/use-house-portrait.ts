'use client'

/**
 * A person's photograph as a URL the browser can load — from the family
 * you're standing in, or from any other family you're signed into.
 *
 * Thumbnail URLs are fetched by the BROWSER as a plain <img src>, so the
 * token rides in the query string (see mediaApi.getMediaThumbnailUrl). For
 * the active house that URL is synchronous; for another house it needs THAT
 * house's server and THAT house's token, which may have to be refreshed
 * first — hence a query rather than a plain call.
 *
 * Returns null while resolving and when there is no photograph, which the
 * caller must render as the silhouette rather than as a broken image.
 */

import { useQuery } from '@tanstack/react-query'
import { mediaApi } from '@/lib/api/media'
import { ensureFreshHouseToken } from '@/lib/auth/refresh'
import { getHouse } from '@/lib/auth/sessions'
import { useHouses } from '@/hooks/use-houses'
import type { Portrait } from '@/lib/people/portrait'

function cropPath(rect?: Portrait['rect']): string {
  return rect ? `/cropped/${rect[0]}/${rect[1]}/${rect[2]}/${rect[3]}` : ''
}

export function useHousePortraitUrl(
  portrait: Portrait | null | undefined,
  houseId?: string | null,
  size: number = 400
): string | null {
  const { activeId } = useHouses()
  const foreign = Boolean(houseId) && houseId !== activeId

  const query = useQuery({
    queryKey: ['house-portrait', houseId, portrait?.handle, portrait?.rect?.join(','), size],
    enabled: foreign && Boolean(portrait?.handle),
    // A token outlives this by far; re-minting one per render would be the
    // expensive part, not the image.
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const house = getHouse(houseId!)
      if (!house) return null
      const token = await ensureFreshHouseToken(house)
      if (!token) return null
      return `${house.serverUrl}/api/media/${portrait!.handle}${cropPath(portrait!.rect)}/thumbnail/${size}?jwt=${token}`
    },
  })

  if (!portrait?.handle) return null
  if (!foreign) return mediaApi.getMediaThumbnailUrl(portrait.handle, size, portrait.rect)
  return query.data ?? null
}
