/**
 * API Response Types
 */

export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

export interface ApiError {
  error: string
  message?: string
  code?: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

/**
 * JWT Token Types
 */

export interface TokenClaims {
  sub: string
  exp: number
  iat: number
  tree?: string
  permissions?: string[]
  role?: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresAt: number
  idToken?: string
}

/**
 * Permission Types
 */

export type Permission =
  | 'AddObject'
  | 'EditObject'
  | 'ViewPrivate'
  | 'EditOtherUser'
  | 'UseChat'
  | 'UpgradeSchema'

export interface Permissions {
  canAdd: boolean
  canEdit: boolean
  canViewPrivate: boolean
  canManageUsers: boolean
  canUseChat: boolean
  canUpgradeTree: boolean
}

/**
 * Database Info Types
 */

export interface DatabaseInfo {
  database?: {
    name?: string
    schema?: string
    actual_schema?: string
  }
  locale?: {
    language?: string
  }
  object_counts?: {
    people?: number
    families?: number
    events?: number
    places?: number
    sources?: number
    citations?: number
    repositories?: number
    media?: number
    notes?: number
    tags?: number
  }
  gramps_webapi?: {
    version?: string
    schema_version?: string
  }
  search?: {
    sifts?: {
      version?: string
      count?: number
    }
  }
}

/**
 * Settings Types
 */

export interface UserSettings {
  lang?: string
  serverLang?: string
  theme?: 'light' | 'dark' | 'system'
  homePerson?: string
  defaultPlaceId?: string
  [key: string]: unknown
}

/**
 * Query Options
 */

export interface QueryOptions {
  page?: number
  pageSize?: number
  sort?: string[]
  filter?: string
  extend?: string[]
  profile?: string
  locale?: string
  [key: string]: unknown
}

/**
 * API Request Options
 */

export interface ApiRequestOptions {
  dbChanged?: boolean
  skipAuth?: boolean
  signal?: AbortSignal
}
