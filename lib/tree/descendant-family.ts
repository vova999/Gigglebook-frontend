/**
 * Who sits under an ancestor — the seats of a chi, read from the tree.
 *
 * Gramps already knows this shape: its `IsDescendantFamilyOf` filter matches
 * every descendant of a person AND the spouse of each of them; with the
 * inclusive flag it seats the ancestor and the ancestor's spouses too. That
 * is exactly a chi — the married-in aunt who runs every giỗ is in — so the
 * app asks the tree for the set instead of walking families by hand.
 *
 * Runs against the ACTIVE house (filter rules go through the main API
 * client); callers step into the family first. Throws rather than returning
 * an empty list: an empty answer would found a chi with nobody in it.
 */

import { apiClient } from '@/lib/api/client'
import { getPersonName, peopleApi } from '@/lib/api/people'
import { encodeRules } from '@/lib/api/tree'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

export interface DescendantFamilyMember {
  handle: string
  grampsId: string
  /** Gramps gender: 0 female, 1 male, 2 unknown; null when unrecorded. */
  gender: number | null
  name: string
}

export interface DescendantFamily {
  anchor: DescendantFamilyMember
  /** Everyone seated, the anchor included. */
  people: DescendantFamilyMember[]
}

function member(person: Person): DescendantFamilyMember {
  return {
    handle: person.handle as string,
    grampsId: person.gramps_id ?? '',
    gender: typeof person.gender === 'number' ? person.gender : null,
    name: getPersonName(person),
  }
}

export async function fetchDescendantFamily(anchorHandle: string): Promise<DescendantFamily> {
  const anchor = await peopleApi.getPerson(anchorHandle)
  if (!anchor.gramps_id) {
    throw new Error(t('This person has no ID in the tree'))
  }
  // Exactly two values — Gramps checks the count against the rule's labels
  // (ID, Inclusive). "1" seats the ancestor and their spouses as well.
  const rules = encodeRules({
    function: 'and',
    rules: [{ name: 'IsDescendantFamilyOf', values: [anchor.gramps_id, '1'] }],
  })
  // No page/pagesize: Gramps paginates only when both are given, and a chi
  // must never be silently cut to a first slice.
  const response = await apiClient.get<Person[]>(
    `/api/people/?rules=${rules}&keys=handle,gramps_id,gender,primary_name`
  )
  if (!('data' in response) || !Array.isArray(response.data)) {
    throw new Error(response.error || t('Could not read the tree'))
  }
  const people = response.data.filter((p) => p.handle).map(member)
  if (!people.some((p) => p.handle === anchorHandle)) {
    throw new Error(t('The tree did not answer for this ancestor'))
  }
  return { anchor: member(anchor), people }
}
