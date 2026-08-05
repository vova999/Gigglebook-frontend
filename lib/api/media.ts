/**
 * Media API Module
 * API client for Media operations including file uploads
 */

import { apiClient } from './client'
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
   * Upload media file
   */
  uploadMedia: async (file: File, metadata?: Partial<Media>): Promise<Media> => {
    const formData = new FormData()
    formData.append('file', file)

    if (metadata) {
      // Add metadata as JSON
      Object.entries(metadata).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
        }
      })
    }

    // Upload with multipart/form-data
    const token = getAccessToken()
    const response = await fetch(`${API_URL}/api/media/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || errorData.message || 'Failed to upload media')
    }

    return response.json()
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
   */
  getMediaFileUrl: (handle: string): string => {
    const token = getAccessToken()
    return `${API_URL}/api/media/${handle}/file${token ? `?jwt=${token}` : ''}`
  },

  /**
   * Get media thumbnail URL. NOTE: size is a PATH param —
   * /api/media/{handle}/thumbnail/{size} — not a query param (404 otherwise).
   */
  getMediaThumbnailUrl: (handle: string, size: number = 200): string => {
    const token = getAccessToken()
    return `${API_URL}/api/media/${handle}/thumbnail/${size}${token ? `?jwt=${token}` : ''}`
  },

  /**
   * Download media file
   */
  downloadMedia: async (handle: string): Promise<Blob> => {
    const token = getAccessToken()
    const response = await fetch(`${API_URL}/api/media/${handle}/file`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to download media file')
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
