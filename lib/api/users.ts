/**
 * Users API Module — own-user profile from Gramps Web.
 */

import { apiClient } from './client'

export interface OwnUser {
  name: string
  email?: string
  full_name?: string
  role?: number
}

export const usersApi = {
  /**
   * Get the logged-in user's profile ("-" = self in Gramps Web API).
   */
  getOwnUser: async (): Promise<OwnUser> => {
    const response = await apiClient.get<OwnUser>('/api/users/-/')

    if ('data' in response && response.data) {
      return response.data
    }

    throw new Error(('error' in response && response.error) || 'Failed to fetch user profile')
  },
}
