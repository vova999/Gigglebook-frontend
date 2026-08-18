/**
 * House-scoped giỗ incense. The altar's candidate is routinely a FOREIGN
 * house in multi-house setups, and incense is the day's primary action —
 * so unlike offerings/attendees (active-house only, for now), incense
 * carries the right house token from day one.
 */

import type { GioIncense } from '@/types/social'
import type { HouseSession } from '@/lib/auth/sessions'
import { getSocialApi } from './index'
import { houseSocialFetch } from './house-feed'

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? ''

export async function fetchHouseIncense(
  house: HouseSession,
  handle: string,
  year: number
): Promise<GioIncense> {
  if (!BASE_URL) return getSocialApi().getGioIncense(handle, year)
  return houseSocialFetch<GioIncense>(
    house,
    `/v1/gio/${encodeURIComponent(handle)}/incense?year=${year}`
  )
}

export async function setHouseIncense(
  house: HouseSession,
  handle: string,
  year: number,
  lit: boolean
): Promise<GioIncense> {
  if (!BASE_URL) return getSocialApi().setGioIncense(handle, year, lit)
  return houseSocialFetch<GioIncense>(house, `/v1/gio/${encodeURIComponent(handle)}/incense`, {
    method: 'PUT',
    body: JSON.stringify({ year, lit }),
  })
}
