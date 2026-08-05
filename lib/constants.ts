/**
 * Application-wide constants
 */

export const APP_NAME = 'VietFam'
export const APP_VERSION = '1.0.0'

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

// Ensure we're using the right API URL at runtime
if (typeof window !== 'undefined') {
  console.log('📡 API URL configured:', API_URL)
}

export const MINIMUM_API_VERSION = '3.3.0'

export const ACCESS_TOKEN_EXPIRY_MS = 15 * 60 * 1000 // 15 minutes

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  ACCESS_TOKEN_EXPIRES: 'access_token_expires',
  REFRESH_TOKEN: 'refresh_token',
  ID_TOKEN: 'id_token',
  SETTINGS: 'grampsjs_settings',
  SETTINGS_TREE: 'grampsjs_settings_tree',
  THEME: 'grampsjs_theme',
  RECENT_OBJECTS: 'recentObjects',
  SESSIONS: 'vietfam_sessions',
} as const

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  PEOPLE: '/people',
  FAMILIES: '/families',
  PLACES: '/places',
  EVENTS: '/events',
  SOURCES: '/sources',
  CITATIONS: '/citations',
  REPOSITORIES: '/repositories',
  NOTES: '/notes',
  MEDIA: '/media',
  BLOG: '/blog',
  MAP: '/map',
  TREE: '/tree',
  CHARTS: '/charts',
  CHAT: '/chat',
  SEARCH: '/search',
  TASKS: '/tasks',
  EXPORT: '/export',
  SETTINGS: '/settings',
} as const

export const PERMISSIONS = {
  ADD_OBJECT: 'AddObject',
  EDIT_OBJECT: 'EditObject',
  VIEW_PRIVATE: 'ViewPrivate',
  EDIT_OTHER_USER: 'EditOtherUser',
  USE_CHAT: 'UseChat',
  UPGRADE_SCHEMA: 'UpgradeSchema',
} as const

export const OBJECT_TYPES = {
  PERSON: 'person',
  FAMILY: 'family',
  PLACE: 'place',
  EVENT: 'event',
  SOURCE: 'source',
  CITATION: 'citation',
  REPOSITORY: 'repository',
  NOTE: 'note',
  MEDIA: 'media',
  TAG: 'tag',
} as const

export const LOADING_STATES = {
  INITIAL: 0,
  UNAUTHORIZED: 1,
  UNAUTHORIZED_NO_CONNECTION: 2,
  NO_OWNER: 3,
  DB_SCHEMA_MISMATCH: 4,
  READY: 10,
} as const

export const THEME_OPTIONS = ['light', 'dark', 'system'] as const

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100
