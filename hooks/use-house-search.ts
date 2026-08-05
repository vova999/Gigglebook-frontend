'use client'

/**
 * Search your OTHER families alongside the active one. Each non-active
 * house is queried with its own token; groups come back per family, with
 * unreachable houses reported by name (never silently dropped — a search
 * miss must mean "not recorded", not "didn't look").
 */

import { useQueries } from '@tanstack/react-query'
import { fetchHouseSearch, type SearchPage } from '@/lib/api/house-search'
import { useHouses } from '@/hooks/use-houses'
import type { HouseSession } from '@/lib/auth/sessions'

export interface OtherFamilyResults {
  house: HouseSession
  hits: SearchPage['hits']
  totalCount: number
  isError: boolean
}

export function useOtherFamiliesSearch(query: string, perHouse: number = 5) {
  const { houses, activeId } = useHouses()
  const others = houses.filter((h) => h.id !== activeId)

  const results = useQueries({
    queries: others.map((house) => ({
      queryKey: ['house-search', house.id, query],
      queryFn: () => fetchHouseSearch(house, query, perHouse),
      enabled: !!query,
      staleTime: 30_000,
      retry: 1,
    })),
  })

  const groups: OtherFamilyResults[] = others.map((house, index) => {
    const result = results[index]
    return {
      house,
      hits: result?.data?.hits ?? [],
      totalCount: result?.data?.totalCount ?? 0,
      isError: Boolean(result?.isError),
    }
  })

  return {
    groups,
    isLoading: results.some((r) => r.isLoading),
    multiHouse: houses.length > 1,
  }
}
