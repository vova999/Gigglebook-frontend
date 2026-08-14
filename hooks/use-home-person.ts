'use client'

/**
 * "Where does the tree open?" — your place in the ACTIVE family.
 *
 * The saved home person wins if there is one; otherwise the person record
 * this account claimed. The claim is stored as a Gramps *handle* while every
 * chart speaks *gramps_id*, so this hook does the one lookup that bridges
 * them — reusing the `['person', handle]` query the person page already
 * warms, so on a return visit it costs nothing.
 */

import { useEffect, useState } from 'react'
import { useMyClaim } from '@/hooks/use-identity'
import { usePerson } from '@/hooks/use-people'
import { HOUSE_CHANGED_EVENT } from '@/lib/auth/sessions'
import { getHomePerson } from '@/lib/auth/tokens'

export interface HomePerson {
  /** Gramps id to centre the tree on, or null if we have no idea who you are. */
  grampsId: string | null
  /** Where it came from — 'setting' beats 'claim'. */
  source: 'setting' | 'claim' | null
  /** True while the claim (or its record) is still resolving. */
  isLoading: boolean
}

export function useHomePerson(): HomePerson {
  // localStorage is browser-only and per-tree, so read after mount and again
  // whenever the active family changes or settings are written.
  const [stored, setStored] = useState<string | null>(null)
  useEffect(() => {
    const read = () => setStored(getHomePerson())
    read()
    window.addEventListener(HOUSE_CHANGED_EVENT, read)
    window.addEventListener('settings:changed', read)
    return () => {
      window.removeEventListener(HOUSE_CHANGED_EVENT, read)
      window.removeEventListener('settings:changed', read)
    }
  }, [])

  const { myPersonHandle, isLoading: claimLoading } = useMyClaim()
  const { data: claimedPerson, isLoading: personLoading } = usePerson(myPersonHandle ?? '', {
    enabled: Boolean(myPersonHandle) && !stored,
  })

  if (stored) return { grampsId: stored, source: 'setting', isLoading: false }

  // `useApiQuery` widens to Person | ApiResponse | ApiError; narrow rather
  // than cast, so a shape change here fails loudly instead of reading undefined.
  const claimedId =
    claimedPerson && 'gramps_id' in claimedPerson ? (claimedPerson.gramps_id ?? null) : null
  if (claimedId) return { grampsId: claimedId, source: 'claim', isLoading: false }

  return {
    grampsId: null,
    source: null,
    isLoading: claimLoading || (Boolean(myPersonHandle) && personLoading),
  }
}
