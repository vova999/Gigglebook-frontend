'use client'

/**
 * The atlas of the record: every place the family's history touches, on one
 * full-bleed interactive map. All information lives inside the map — the
 * floating places panel lists all places (search, activity, living roots) and
 * flips to a detail view on selection: what happened there, and to whom.
 */

import '@/app/vietfam.css'
import { useMapData } from '@/hooks/use-map-data'
import { FamilyMap } from '@/components/maps/family-map'
import { t } from '@/lib/i18n'

export default function MapPage() {
  const { isLoading, isError, places, totals } = useMapData()

  return (
    <div className="vietfam" style={{ height: 'calc(100vh - 4rem)', background: 'var(--paper-100)' }}>
      {isError ? (
        <div
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--vf-font-display)',
            fontStyle: 'italic',
            fontSize: 16,
            color: 'var(--vf-fg-3)',
          }}
        >
          {t('The atlas could not be read. Check your connection and try again.')}
        </div>
      ) : (
        <FamilyMap places={places} loading={isLoading} totals={totals} />
      )}
    </div>
  )
}
