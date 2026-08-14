'use client'

/**
 * The merged remembrance calendar: every giỗ across every signed-in house,
 * one chronological list. Houses that can't be reached are reported loudly
 * (name + last-synced), never silently dropped — a missing giỗ is the one
 * failure this feature exists to prevent.
 */

import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { deriveGioCandidates } from '@/lib/home/gio'
import { fetchHouseDeathRecords, type MergedGioEntry } from '@/lib/home/merged-gio'
import { useHouses } from '@/hooks/use-houses'

export interface UnreachableHouse {
  houseId: string
  label: string
  /** ms epoch of the last successful sync, if any. */
  lastSyncedAt: number | null
}

export function useMergedGio(horizonDays: number = 120) {
  const { houses, activeId } = useHouses()

  const results = useQueries({
    queries: houses.map((house) => ({
      queryKey: ['merged-gio', house.id],
      queryFn: () => fetchHouseDeathRecords(house),
      staleTime: 10 * 60 * 1000, // death dates barely change
      retry: 1,
    })),
  })

  // One string, not a spread. `results` holds one entry per house, so a
  // spread dependency array changes LENGTH — when houses are first read out
  // of storage (0 → n), and whenever one is joined or left — and React
  // requires a constant size. Same information, fixed shape.
  const signature = results.map((r) => `${r.status}:${r.dataUpdatedAt}`).join('|')

  return useMemo(() => {
    const entries: MergedGioEntry[] = []
    const unreachable: UnreachableHouse[] = []
    let isLoading = false

    houses.forEach((house, index) => {
      const result = results[index]
      if (!result) return
      if (result.isLoading) {
        isLoading = true
        return
      }
      if (result.isError || !result.data) {
        unreachable.push({
          houseId: house.id,
          label: house.label,
          lastSyncedAt: house.lastSyncedAt,
        })
        return
      }
      for (const candidate of deriveGioCandidates(result.data, new Date(), horizonDays)) {
        entries.push({ ...candidate, houseId: house.id, houseLabel: house.label })
      }
    })

    entries.sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name))
    return { entries, unreachable, isLoading, houses, activeId, multiHouse: houses.length > 1 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [houses, activeId, horizonDays, signature])
}
