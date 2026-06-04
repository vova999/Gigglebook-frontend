# External Integrations

**Analysis Date:** 2026-02-03

## APIs & External Services

**Genealogy Backend:**
- Gramps Web API - Core genealogical data and genealogy operations
  - SDK/Client: Custom HTTP client in `lib/api/client.ts` using native `fetch` API
  - Auth: JWT Bearer tokens (access_token, refresh_token)
  - Base URL: `NEXT_PUBLIC_API_URL` environment variable (default: `http://localhost:5000`, typically `http://localhost:5555` for development)
  - API Version Required: >= 3.3.0 (enforced constant `MINIMUM_API_VERSION` in `lib/constants.ts`)
  - Endpoints: Standard REST endpoints under `/api/*` prefix
    - `POST /api/token/` - Login with username/password
    - `POST /api/token/refresh/` - Refresh access token using refresh token
    - `POST /api/users/` - User registration
    - `GET /api/people/` - List people (paginated, supports locale and profile parameters)
    - `GET|POST|PUT|DELETE /api/people/{handle}` - Person CRUD operations
    - `GET /api/people/{handle}/families` - Person's spouse families
    - `GET /api/people/{handle}/parent_families` - Person's parent families
    - `GET /api/people/{handle}/timeline` - Person's event timeline
    - `GET /api/people/{handle}/media` - Person's media items
    - Similar patterns for: `families`, `places`, `events`, `sources`, `citations`, `repositories`, `notes`, `media`
  - Pagination: Uses `X-Total-Count` response header for total count
  - Trailing slashes: Required before query parameters (normalized by client)
  - CORS: Handled by backend

## Data Storage

**Databases:**
- None directly from frontend. All data flows through Gramps Web API backend
- Backend manages SQLite/PostgreSQL genealogical database

**File Storage:**
- Media uploads: Handled through Gramps Web API `/api/media/` endpoints
- Media retrieval: Files served from backend with authenticated access

**Local Storage (Browser):**
- `localStorage` used for client-side state:
  - `access_token` - JWT access token
  - `access_token_expires` - Token expiration timestamp
  - `refresh_token` - JWT refresh token for token renewal
  - `id_token` - Identity token (storage defined but may not be used)
  - `grampsjs_settings` - Global application settings (language, theme)
  - `grampsjs_settings_tree` - Tree-specific settings (e.g., homePerson)
  - `grampsjs_theme` - Theme preference
  - `recentObjects` - Recently viewed genealogical objects
  - Storage keys defined in `lib/constants.ts` under `STORAGE_KEYS`

**Caching:**
- TanStack React Query with configuration:
  - Stale time: 1 minute
  - Garbage collection time: 5 minutes
  - Retry failed queries once
  - No auto-refetch on window focus
  - Managed via `QueryClient` in `app/providers.tsx`

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based authentication (no third-party auth service)
- Implementation: Token management in `lib/auth/tokens.ts`
  - Login endpoint: `POST /api/token/` with username/password
  - Token refresh: `POST /api/token/refresh/` with refresh token
  - Tokens stored in localStorage with expiration tracking
  - Automatic token refresh before expiration (1-minute buffer)
  - Permission mapping from token claims:
    - `AddObject` → `canAdd`
    - `EditObject` → `canEdit`
    - `ViewPrivate` → `canViewPrivate`
    - `EditOtherUser` → `canManageUsers`
    - `UseChat` → `canUseChat`
    - `UpgradeSchema` → `canUpgradeTree`

**Token Structure:**
- JWT tokens decoded using `jwt-decode` library
- Claims structure:
  - `exp` - Expiration timestamp
  - `tree` - Tree ID/name for multi-tree support
  - `permissions` - Array of permission strings
  - Other standard JWT fields

**Auth Context:**
- Provided by `contexts/auth-context` (imported in providers)
- Wraps entire application for global auth state

## Monitoring & Observability

**Error Tracking:**
- Not detected - No Sentry, LogRocket, or similar service configured

**Logs:**
- Browser console (`console.log`, `console.warn`, `console.error`)
- API client logs auth token refresh attempts and network errors in `lib/api/client.ts`
- Examples:
  - "Refresh token invalid, logging out" - When refresh fails with 401/403
  - "Token refresh failed" - Network errors during token refresh
  - "📡 API URL configured:" - API configuration logging

**ReactQueryDevtools:**
- Development-only tool exposed in `app/providers.tsx`
- Helps inspect and debug React Query state

**Toast Notifications:**
- Sonner library configured in providers for user-facing notifications
- Position: bottom-left
- Rich colors enabled

## CI/CD & Deployment

**Hosting:**
- Not specified in codebase. Next.js supports:
  - Vercel (native Next.js hosting)
  - Self-hosted Node.js
  - Static export with `next export`
  - Docker container deployment

**CI Pipeline:**
- Not configured - No GitHub Actions, GitLab CI, or similar found

**Build Output:**
- Next.js build generates `.next/` directory (excluded from git)
- Startup: `npm run build` then `npm run start` or `npm run dev` for development

## Environment Configuration

**Required env vars:**
- `NEXT_PUBLIC_API_URL` - Backend API URL (critical, defaults to `http://localhost:5000`)
  - Must be set in `.env.local` for correct backend communication
  - Example: `NEXT_PUBLIC_API_URL=http://localhost:5555`

**Optional env vars:**
- None explicitly defined beyond `NEXT_PUBLIC_API_URL`

**Secrets location:**
- `.env.local` - Local environment file (git-ignored)
- Tokens stored in browser localStorage (not ideal for secrets, but acceptable for client-side auth tokens)

**Configuration Files:**
- `next.config.ts` - Exposes `NEXT_PUBLIC_API_URL` to client via Next.js env configuration
- `.env.local` - Runtime environment overrides

## Webhooks & Callbacks

**Incoming:**
- Not implemented - Frontend is client-side only

**Outgoing:**
- Custom event system for local state synchronization:
  - `user:loggedout` - Fired when user logs out (defined in `lib/auth/tokens.ts`)
  - `settings:changed` - Fired when application or tree settings updated
  - Listened to by components via `window.addEventListener('user:loggedout', ...)`
  - Implementation: `window.dispatchEvent(new CustomEvent(...))`

## API Client Implementation

**Architecture:**
- Centralized API client in `lib/api/client.ts` (singleton pattern via `apiClient` export)
- Wraps native `fetch` API
- Handles:
  - Request/response serialization
  - Authorization header management
  - Automatic token refresh on 401
  - Error normalization
  - Endpoint normalization (trailing slashes)

**Specific API Modules:**
- `lib/api/people.ts` - Person CRUD and relationships
- `lib/api/families.ts` - Family CRUD operations
- `lib/api/places.ts` - Place CRUD operations
- `lib/api/events.ts` - Event CRUD operations
- `lib/api/sources.ts` - Source CRUD operations
- `lib/api/citations.ts` - Citation CRUD operations
- `lib/api/repositories.ts` - Repository CRUD operations
- `lib/api/notes.ts` - Note CRUD operations
- `lib/api/media.ts` - Media upload/download with special handling
- `lib/api/tree.ts` - Genealogy tree-specific operations

**Request/Response Pattern:**
- Response type: `ApiResponse<T> | ApiError` (discriminated union)
- Success: `{ data: T, totalCount?: number }`
- Error: `{ error: string, message?: string, code: number }`
- Clients check with `if ('data' in response)` to distinguish

## Geographic Integration

**Maps:**
- MapLibre GL with React Map GL wrapper
- Used on `/map` route
- Backend provides geographic coordinates for places
- No external map tile providers specified (MapLibre defaults to OSM if not configured)

## Visualization Libraries

**Graph/Tree Rendering:**
- D3.js for tree diagrams and genealogy visualization
- Used in `/tree` and `/charts` routes
- Includes hierarchical layout via `d3-hierarchy`
- Interactive zoom/pan via `d3-zoom`

---

*Integration audit: 2026-02-03*
