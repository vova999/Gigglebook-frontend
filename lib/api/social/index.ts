/**
 * Social API entry point. The UI always goes through getSocialApi():
 * - NEXT_PUBLIC_SOCIAL_API_URL set   → real adapter (vietfam-social service)
 * - unset                            → mock adapter (design-parity demo data)
 */

import type { SocialApi } from '@/types/social'
import { mockSocialApi } from './mock'
import { realSocialApi } from './client'

export const SOCIAL_API_URL: string | null = process.env.NEXT_PUBLIC_SOCIAL_API_URL ?? null

export function getSocialApi(): SocialApi {
  return SOCIAL_API_URL ? realSocialApi : mockSocialApi
}

export function isSocialBackendConnected(): boolean {
  return SOCIAL_API_URL !== null
}
