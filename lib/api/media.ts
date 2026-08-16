/**
 * Media API Module
 * API client for Media operations including file uploads
 */

import { apiClient, authedFetch, grampsErrorMessage } from './client'
import { createdIn, unwrap, type TransactionRecord } from './transactions'
import { getAccessToken } from '@/lib/auth/tokens'
import { API_URL } from '@/lib/constants'
import type { Media } from '@/types/models'

/**
 * Media API endpoints
 */
export const mediaApi = {
  /**
   * Get list of media objects
   */
  getMedia: async (params?: {
    page?: number
    pageSize?: number
  }): Promise<Media[]> => {
    const queryParams = new URLSearchParams()

    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.pageSize) queryParams.set('pagesize', params.pageSize.toString())

    const endpoint = `/api/media/?${queryParams.toString()}`
    const response = await apiClient.get<Media[]>(endpoint)

    if ('data' in response && response.data) {
      return response.data
    }

    throw new Error(('error' in response && response.error) || 'Failed to fetch media')
  },

  /**
   * Get single media object by handle
   */
  getMediaObject: async (handle: string): Promise<Media> => {
    const response = await apiClient.get<Media>(`/api/media/${handle}`)

    if ('data' in response && response.data) {
      return response.data
    }

    throw new Error(('error' in response && response.error) || 'Failed to fetch media object')
  },

  /**
   * Upload media file.
   *
   * `POST /api/media/` takes the RAW FILE BYTES as the body — not multipart
   * form data — and answers with a transaction array, mirroring the official
   * client's GrampsjsFormNewMedia. A follow-up PUT then sets the description
   * (and any caller metadata); it defaults to the filename sans extension.
   */
  uploadMedia: async (file: File, metadata?: Partial<Media>): Promise<Media> => {
    // `authedFetch`, not bare `fetch`: this is the only write in the app that
    // does not go through ApiClient, and with a plain `getAccessToken()` it
    // was also the only one that could not survive the 15-minute token
    // lifetime. An idle session got "UNAUTHORIZED" on the first upload.
    const response = await authedFetch(`${API_URL}/api/media/`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        // No Content-Type: the browser sends the file's own mime type.
      },
      body: file,
    })

    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      throw new Error(grampsErrorMessage(payload, response, 'Failed to upload media'))
    }

    const record = createdIn(payload as TransactionRecord[], 'Media')
    const media = {
      ...(record.new as Partial<Media>),
      handle: record.handle,
      desc: file.name.replace(/\.[^/.]+$/, ''),
      ...metadata,
    } as Media
    unwrap(
      await apiClient.put<TransactionRecord[]>(`/api/media/${record.handle}`, media),
      'describe the uploaded media'
    )
    return media
  },

  /**
   * Update media object metadata
   */
  updateMedia: async (handle: string, data: Partial<Media>): Promise<Media> => {
    const response = await apiClient.put<Media>(`/api/media/${handle}`, data)

    if ('data' in response && response.data) {
      return response.data
    }

    throw new Error(('error' in response && response.error) || 'Failed to update media')
  },

  /**
   * Delete media object
   */
  deleteMedia: async (handle: string): Promise<void> => {
    const response = await apiClient.delete(`/api/media/${handle}`)

    if ('error' in response) {
      throw new Error(response.error || 'Failed to delete media')
    }
  },

  /**
   * Get media file URL (for viewing/downloading).
   *
   * Media file/thumbnail endpoints are fetched by the BROWSER via plain
   * <img src>, which can't send an Authorization header — Gramps Web
   * accepts the token as a `jwt` query param for exactly this case (the
   * official client does the same).
   *
   * That makes these two the one place a stale token cannot be recovered
   * from: the URL is built synchronously and the browser fetches it without
   * us. Keeping the token alive is therefore the AuthProvider's job (see its
   * keep-fresh effect), not something a retry here could fix.
   */
  getMediaFileUrl: (handle: string): string => {
    const token = getAccessToken()
    return `${API_URL}/api/media/${handle}/file${token ? `?jwt=${token}` : ''}`
  },

  /**
   * Get media thumbnail URL. NOTE: size is a PATH param —
   * /api/media/{handle}/thumbnail/{size} — not a query param (404 otherwise).
   *
   * `rect` crops the thumbnail to a region given in PERCENT of the image,
   * which is how a MediaRef frames one face inside a group photo. That is
   * also a path — `/cropped/{x1}/{y1}/{x2}/{y2}/thumbnail/{size}` — and the
   * server answers 500 for a rect enclosing no area, so pass one through
   * `portraitRect` rather than straight off the wire.
   */
  getMediaThumbnailUrl: (
    handle: string,
    size: number = 200,
    rect?: [number, number, number, number]
  ): string => {
    const token = getAccessToken()
    const crop = rect ? `/cropped/${rect[0]}/${rect[1]}/${rect[2]}/${rect[3]}` : ''
    return `${API_URL}/api/media/${handle}${crop}/thumbnail/${size}${token ? `?jwt=${token}` : ''}`
  },

  /**
   * Download media file
   */
  downloadMedia: async (handle: string): Promise<Blob> => {
    const response = await authedFetch(`${API_URL}/api/media/${handle}/file`)

    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null)
      throw new Error(grampsErrorMessage(payload, response, 'Failed to download media file'))
    }

    return response.blob()
  },
}

/**
 * Helper functions for media
 */

/**
 * Check if media is an image
 */
export function isMediaImage(media: Media): boolean {
  return media.mime?.startsWith('image/') || false
}

/**
 * Check if media is a video
 */
export function isMediaVideo(media: Media): boolean {
  return media.mime?.startsWith('video/') || false
}

/**
 * Get media type icon name
 */
export function getMediaTypeIcon(media: Media): string {
  if (isMediaImage(media)) return 'Image'
  if (isMediaVideo(media)) return 'Video'
  if (media.mime?.startsWith('audio/')) return 'Music'
  if (media.mime === 'application/pdf') return 'FileText'
  return 'File'
}
