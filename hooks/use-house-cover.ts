'use client'

/**
 * One house's cover photo — fetched with that house's own token, like the
 * roster. `change` is the keeper's lever: a File uploads and becomes the
 * cover, null takes the cover down; either way every member's family page
 * changes, because the choice lives on the social service, not the device.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getHouseSettings,
  setHouseCover,
  uploadHouseCover,
  type HouseSettings,
} from '@/lib/api/social/house-settings'
import { isMembershipAvailable } from '@/lib/api/social/membership'
import { getHouse } from '@/lib/auth/sessions'
import { t } from '@/lib/i18n'

export function useHouseCover(houseId: string) {
  const queryClient = useQueryClient()

  const query = useQuery<HouseSettings>({
    queryKey: ['house-settings', houseId],
    queryFn: () => getHouseSettings(getHouse(houseId)!),
    staleTime: 5 * 60 * 1000,
    enabled: isMembershipAvailable() && Boolean(getHouse(houseId)),
  })

  const change = useMutation({
    mutationFn: async (file: File | null) => {
      const house = getHouse(houseId)
      if (!house) throw new Error(t('{family}: session expired', { family: houseId }))
      const url = file ? await uploadHouseCover(house, file) : null
      return setHouseCover(house, url)
    },
    onSuccess: (settings, file) => {
      queryClient.setQueryData(['house-settings', houseId], settings)
      toast.success(file ? t('Cover photo updated') : t('Cover photo removed'))
    },
    onError: (error: Error) =>
      toast.error(error.message || t('Could not change the cover photo')),
  })

  return {
    coverUrl: query.data?.coverUrl ?? null,
    /** The setting has answered — "no cover" is a fact, not a guess. */
    ready: query.isSuccess,
    change,
  }
}
