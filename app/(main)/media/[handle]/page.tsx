'use client'

/**
 * One photo, held up to the light. The image leads; underneath it, what the
 * record knows — the caption, the date, and who appears in or is tied to it
 * (backlinks into the tree). Search hits for media land here.
 */

import '@/app/vietfam.css'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api/client'
import { mediaApi } from '@/lib/api/media'
import { useHandleNames } from '@/hooks/use-home-data'
import { extractYMD } from '@/lib/home/gramps-dates'
import { SectionMark } from '@/components/home/primitives'
import type { Media } from '@/types/models'
import { t } from '@/lib/i18n'

type MediaWithBacklinks = Media & {
  backlinks?: Record<string, string[]>
}

async function fetchMedia(handle: string): Promise<MediaWithBacklinks> {
  const response = await apiClient.get<MediaWithBacklinks>(
    `/api/media/${handle}?backlinks=1`
  )
  if (!('data' in response) || !response.data) {
    throw new Error(('error' in response && response.error) || t('Failed to fetch the photo'))
  }
  return response.data
}

function dateLabel(date: unknown): string | null {
  const ymd = extractYMD(date)
  if (!ymd || !ymd.y) return null
  if (ymd.m && ymd.d) return `${ymd.d}/${ymd.m}/${ymd.y}`
  if (ymd.m) return `${ymd.m}/${ymd.y}`
  return String(ymd.y)
}

export default function MediaDetailPage() {
  const params = useParams<{ handle: string }>()
  const handle = params?.handle ?? ''
  const nameOf = useHandleNames()

  const { data: media, isLoading, isError } = useQuery({
    queryKey: ['media', 'detail', handle],
    queryFn: () => fetchMedia(handle),
    enabled: !!handle,
    staleTime: 5 * 60 * 1000,
  })

  const isImage = media?.mime?.startsWith('image/') ?? false
  const people = media?.backlinks?.person ?? []
  const when = media ? dateLabel(media.date) : null

  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '40px 24px 56px' }}>
      <div style={{ maxWidth: 840, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <SectionMark>{t('From the family album')}</SectionMark>
          <Link
            href="/media"
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 13,
              color: 'var(--vf-fg-3)',
              textDecoration: 'none',
            }}
          >
            {t('← All photos')}
          </Link>
        </div>

        {isLoading ? (
          <div
            style={{
              height: 380,
              borderRadius: 12,
              border: '1px solid var(--vf-border)',
              background: 'var(--paper-50)',
            }}
          />
        ) : isError || !media ? (
          <p
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontStyle: 'italic',
              fontSize: 14,
              color: 'var(--vf-fg-3)',
            }}
          >
            {t("This photo could not be found in the family's record.")}
          </p>
        ) : (
          <article
            style={{
              background: '#fff',
              border: '1px solid var(--vf-border)',
              borderRadius: 12,
              boxShadow: 'var(--vf-shadow-sm)',
              overflow: 'hidden',
            }}
          >
            {isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaApi.getMediaFileUrl(media.handle as string)}
                alt={media.desc || t('Family photo')}
                style={{
                  width: '100%',
                  maxHeight: '68vh',
                  objectFit: 'contain',
                  display: 'block',
                  background: 'var(--paper-50)',
                }}
              />
            ) : (
              <div
                style={{
                  padding: '48px 22px',
                  textAlign: 'center',
                  fontFamily: 'var(--vf-font-display)',
                  fontStyle: 'italic',
                  fontSize: 15,
                  color: 'var(--vf-fg-3)',
                  background: 'var(--paper-50)',
                }}
              >
                {t("This isn't a photo ({type}) —", { type: media.mime || t('unknown type') })}{' '}
                <a
                  href={mediaApi.getMediaFileUrl(media.handle as string)}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'var(--bronze-700)' }}
                >
                  {t('open the file')}
                </a>
                .
              </div>
            )}

            <div style={{ padding: '18px 22px 22px' }}>
              {media.desc ? (
                <h1
                  className="vf-display"
                  style={{ fontSize: 26, margin: '0 0 6px', lineHeight: 1.2 }}
                >
                  {media.desc}
                </h1>
              ) : null}

              <div
                style={{
                  fontFamily: 'var(--vf-font-mono)',
                  fontSize: 9,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: 'var(--vf-fg-4)',
                  display: 'flex',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                {when ? <span>· {when}</span> : null}
                {media.gramps_id ? <span>· {media.gramps_id}</span> : null}
                {media.mime ? <span>· {media.mime}</span> : null}
              </div>

              {people.length > 0 ? (
                <div style={{ marginTop: 14 }}>
                  <div
                    style={{
                      fontFamily: 'var(--vf-font-mono)',
                      fontSize: 10,
                      letterSpacing: '0.16em',
                      textTransform: 'uppercase',
                      color: 'var(--bronze-500)',
                      marginBottom: 8,
                    }}
                  >
                    {t('In this photo')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {people.map((personHandle) => (
                      <Link
                        key={personHandle}
                        href={`/people/${personHandle}`}
                        style={{
                          fontFamily: 'var(--vf-font-display)',
                          fontSize: 14,
                          color: 'var(--jade-700)',
                          background: 'var(--jade-50)',
                          border: '1px solid var(--jade-100)',
                          borderRadius: 999,
                          padding: '3px 12px',
                          textDecoration: 'none',
                        }}
                      >
                        {nameOf(personHandle)}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {isImage ? (
                <div style={{ marginTop: 16 }}>
                  <a
                    href={mediaApi.getMediaFileUrl(media.handle as string)}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontFamily: 'var(--vf-font-display)',
                      fontStyle: 'italic',
                      fontSize: 13,
                      color: 'var(--vf-fg-3)',
                    }}
                  >
                    {t('Open the original →')}
                  </a>
                </div>
              ) : null}
            </div>
          </article>
        )}
      </div>
    </div>
  )
}
