'use client'

/**
 * The family album — every photo and document kept in this family's record.
 * A quiet grid: images lead, other files sit as labeled tiles. Family-scoped
 * (the album lives inside one tree, like the tree and the map).
 */

import '@/app/vietfam.css'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { FileText, Film, File as FileIcon, Music } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { mediaApi } from '@/lib/api/media'
import { SectionMark } from '@/components/home/primitives'
import type { Media } from '@/types/models'
import { t } from '@/lib/i18n'

const PAGE_SIZE = 60

interface MediaPage {
  items: Media[]
  totalCount: number
}

async function fetchMediaPage(page: number): Promise<MediaPage> {
  const response = await apiClient.get<Media[]>(
    `/api/media/?keys=handle,mime,desc,gramps_id&page=${page}&pagesize=${PAGE_SIZE}&sort=-change`
  )
  if (!('data' in response) || !response.data) {
    throw new Error(('error' in response && response.error) || t('Failed to fetch media'))
  }
  const totalCount =
    'totalCount' in response && typeof response.totalCount === 'number'
      ? response.totalCount
      : response.data.length
  return { items: response.data, totalCount }
}

function NonImageTile({ media }: { media: Media }) {
  const Icon = media.mime?.startsWith('video/')
    ? Film
    : media.mime?.startsWith('audio/')
      ? Music
      : media.mime === 'application/pdf'
        ? FileText
        : FileIcon
  return (
    <div
      style={{
        width: '100%',
        aspectRatio: '1',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        background: 'var(--paper-50)',
        color: 'var(--vf-fg-3)',
        padding: 10,
      }}
    >
      <Icon className="h-6 w-6" />
      <span
        style={{
          fontFamily: 'var(--vf-font-mono)',
          fontSize: 9,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          textAlign: 'center',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '100%',
          whiteSpace: 'nowrap',
        }}
      >
        {media.desc || media.gramps_id || 'document'}
      </span>
    </div>
  )
}

export default function MediaAlbumPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, isPlaceholderData } = useQuery({
    queryKey: ['media', 'album', page],
    queryFn: () => fetchMediaPage(page),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  const items = data?.items ?? []
  const totalCount = data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto' }}>
        <div style={{ marginBottom: 8 }}>
          <SectionMark>{t('The family album')}</SectionMark>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 24,
          }}
        >
          <h1 className="vf-display" style={{ fontSize: 40, margin: 0 }}>
            {t('Photos')}
          </h1>
          {totalCount > 0 ? (
            <span
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--vf-fg-4)',
              }}
            >
              {t('{n} kept', { n: totalCount })}
            </span>
          ) : null}
        </div>

        {isLoading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: 10,
            }}
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  aspectRatio: '1',
                  borderRadius: 8,
                  background: 'var(--paper-50)',
                  border: '1px solid var(--vf-border)',
                }}
              />
            ))}
          </div>
        ) : isError ? (
          <p
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t('The album could not be reached. Try again in a moment.')}
          </p>
        ) : items.length === 0 ? (
          <p
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t("No photos in this family's record yet.")}
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: 10,
              opacity: isPlaceholderData ? 0.6 : 1,
            }}
          >
            {items.map((media) => (
              <Link
                key={media.handle}
                href={`/media/${media.handle}`}
                title={media.desc || media.gramps_id}
                style={{
                  display: 'block',
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: '1px solid var(--vf-border)',
                  background: '#fff',
                  boxShadow: 'var(--vf-shadow-xs)',
                }}
              >
                {media.mime?.startsWith('image/') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaApi.getMediaThumbnailUrl(media.handle, 300)}
                    alt={media.desc || t('Family photo')}
                    loading="lazy"
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                ) : (
                  <NonImageTile media={media} />
                )}
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 14,
              marginTop: 24,
            }}
          >
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 12 }}
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              {t('← Earlier')}
            </button>
            <span
              style={{
                fontFamily: 'var(--vf-font-mono)',
                fontSize: 10,
                letterSpacing: '0.14em',
                color: 'var(--vf-fg-4)',
              }}
            >
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="vf-btn vf-btn-secondary"
              style={{ fontSize: 12 }}
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              {t('Later →')}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
