# Gramps Web Codebase Overview

## Executive Summary

The Gramps Web project consists of three major components:

1. **gramps-web** (Original Frontend) - LitElement/Web Components based genealogy research app
2. **gramps-web-next** (Modern Refactor) - Next.js 15 TypeScript frontend with modern architecture
3. **gramps-web-api** (Backend) - Python Flask API providing genealogical data services

This document focuses on **gramps-web-next**, the modern refactor underway using Next.js 15, React 18, and TypeScript.

---

## Project Structure

### File Organization

```
gramps-web-next/
├── app/                          # Next.js App Router (35+ routes)
│   ├── (auth)/                   # Authentication routes
│   ├── (main)/                   # Main app routes
│   │   ├── blog/                 # Blog posts
│   │   ├── charts/               # Chart visualizations
│   │   ├── chat/                 # AI Chat interface
│   │   ├── citations/            # Citation management (4 routes)
│   │   ├── dna/                  # DNA analysis features
│   │   ├── events/               # Event management (5 routes)
│   │   ├── export/               # Data export functionality
│   │   ├── families/             # Family relationships (4 routes)
│   │   ├── home/                 # Dashboard/home
│   │   ├── map/                  # Geographic mapping
│   │   ├── media/                # Media gallery and management
│   │   ├── notes/                # Notes management (4 routes)
│   │   ├── people/               # People/persons (5 routes)
│   │   ├── places/               # Places management (5 routes)
│   │   ├── repositories/         # Repository management (4 routes)
│   │   ├── search/               # Search functionality
│   │   ├── settings/             # User settings
│   │   ├── sources/              # Source management (5 routes)
│   │   ├── tasks/                # Task management
│   │   └── tree/                 # Family tree visualization
│   ├── (main)/layout.tsx         # Main app layout
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Landing page
│   └── providers.tsx             # Global providers
│
├── components/                   # React components (25+ files)
│   ├── charts/                   # Chart visualizations (D3.js)
│   ├── data-display/             # Data tables, lists
│   ├── features/                 # Feature-specific components
│   ├── forms/                    # Form inputs and builders
│   ├── layout/                   # Layout components
│   ├── maps/                     # MapLibre integration
│   └── ui/                       # shadcn/ui components
│
├── hooks/                        # Custom React hooks (10+ hooks)
│   ├── use-api.ts                # API integration hook
│   ├── use-auth.ts               # Authentication hook
│   ├── use-people.ts             # People data hook
│   ├── use-families.ts           # Families data hook
│   ├── use-events.ts             # Events data hook
│   ├── use-places.ts             # Places data hook
│   ├── use-sources.ts            # Sources data hook
│   ├── use-citations.ts          # Citations data hook
│   ├── use-repositories.ts       # Repositories data hook
│   ├── use-notes.ts              # Notes data hook
│   └── use-chart.ts              # Chart utilities
│
├── lib/                          # Utility libraries
│   ├── api/                      # API client methods
│   │   ├── client.ts             # Base API client (165 lines)
│   │   ├── events.ts             # Events API (60 lines)
│   │   ├── places.ts             # Places API (72 lines)
│   │   ├── sources.ts            # Sources API (40 lines)
│   │   ├── citations.ts          # Citations API (55 lines)
│   │   ├── repositories.ts       # Repositories API (60 lines)
│   │   └── notes.ts              # Notes API (65 lines)
│   ├── auth/                     # Authentication utilities
│   │   └── tokens.ts             # Token management (105 lines)
│   ├── charts/                   # Chart utilities
│   │   └── types.ts              # Chart type definitions
│   ├── utils.ts                  # General utilities
│   └── constants.ts              # App-wide constants
│
├── types/                        # TypeScript type definitions
│   ├── models.ts                 # Gramps data models
│   └── api.ts                    # API response types
│
├── styles/                       # CSS files
│   └── globals.css               # Global styles (already in app/)
│
├── public/                       # Static assets
│   ├── fonts/                    # Custom fonts
│   ├── images/                   # Brand images
│   └── locales/                  # i18n translation files
│
├── tests/                        # Test files
│   ├── e2e/                      # End-to-end tests (Playwright)
│   ├── integration/              # Integration tests
│   └── unit/                     # Unit tests (Vitest)
│
├── gramps-web/                   # Original frontend (embedded reference)
│   └── src/                      # Original Lit-based components
│
├── Configuration Files
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS configuration
├── components.json               # shadcn/ui configuration
├── .eslintrc.json                # ESLint configuration
├── .prettierrc.json              # Prettier configuration
└── REFACTOR_REINFORCEMENT_PLAN.md # Detailed implementation roadmap
```

---

## Key Technologies

### Frontend Framework & Libraries

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Next.js** | 15.1.6 | React framework with App Router |
| **React** | 18.3.1 | UI library |
| **TypeScript** | 5.7.2 | Type safety |
| **React Query** | 5.62.11 | Data fetching & caching |
| **Zustand** | 5.0.2 | State management |
| **React Hook Form** | 7.65.0 | Form management |
| **Zod** | 3.25.76 | Schema validation |

### UI & Styling

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Tailwind CSS** | 3.4.17 | Utility-first CSS |
| **shadcn/ui** | Latest | Pre-built UI components |
| **Radix UI** | Latest | Headless component primitives |
| **Lucide React** | 0.468.0 | Icon library |
| **Sonner** | 1.7.1 | Toast notifications |

### Data Visualization

| Technology | Version | Purpose |
|-----------|---------|---------|
| **D3.js** | 7.9.0 | Data visualization |
| **D3 modules** | Latest | Specific D3 functionality (axis, scale, hierarchy, zoom) |
| **MapLibre GL** | 4.7.1 | Interactive maps |
| **React Map GL** | 7.1.7 | React wrapper for MapLibre |
| **HPCC WASM** | 2.22.4 | Graphviz for tree layouts |

### Development Tools

| Tool | Version | Purpose |
|-----|---------|---------|
| **ESLint** | 9.18.0 | Code linting |
| **Prettier** | 3.4.2 | Code formatting |
| **Vitest** | 2.1.8 | Unit testing |
| **Playwright** | 1.49.1 | E2E testing |
| **Husky** | 9.1.7 | Git hooks |
| **TypeScript Compiler** | 5.7.2 | Strict mode enabled |

### Utilities & Helpers

| Library | Version | Purpose |
|---------|---------|---------|
| **dayjs** | 1.11.13 | Date/time handling |
| **jwt-decode** | 4.0.0 | JWT token parsing |
| **next-intl** | 3.23.0 | Internationalization |
| **class-variance-authority** | 0.7.1 | CSS class variants |
| **clsx** | 2.1.1 | Conditional classes |
| **cmdk** | 1.0.4 | Command palette |

---

## Architecture Overview

### 1. Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js 15 Frontend                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Pages (App Router)                                              │
│    ↓                                                              │
│  React Components + Hooks                                         │
│    ↓                                                              │
│  React Query (Data Layer)                                        │
│    ↓                                                              │
│  Custom Hooks (Data Logic)                                       │
│    ↓                                                              │
│  API Client (HTTP Layer)                                         │
│    ↓                                                              │
│  REST API (Backend: Gramps Web API)                              │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 2. Authentication Flow

- **Token-based**: JWT with access and refresh tokens
- **Storage**: Browser localStorage with secure fallbacks
- **Auto-refresh**: Tokens automatically refreshed when expired
- **Protected routes**: Auth context guards sensitive pages
- **OAuth support**: OpenID Connect integration possible

### 3. State Management Strategy

- **Global State**: React Context (Auth) + Zustand
- **Server State**: React Query for API data
- **Form State**: React Hook Form with Zod validation
- **UI State**: Local component state + Tailwind CSS

### 4. Component Architecture

```
Pages (Route Components)
  ├─ Layouts (Layout Components)
  │   ├─ Header/Navigation
  │   ├─ Sidebar
  │   └─ Footer
  │
  └─ Feature Components
      ├─ Data Display (Tables, Cards, Lists)
      ├─ Forms (Create, Edit, Filter)
      ├─ Charts (D3.js visualizations)
      └─ Maps (MapLibre integrations)
```

---

## Core Data Types Supported

The system manages 11 core Gramps genealogical objects:

| Object Type | Status | Implementation | API Routes |
|-------------|--------|---|---|
| **Person** | Complete | Full CRUD | `GET /api/people/`, `POST /api/people/` |
| **Family** | Complete | Full CRUD | `GET /api/families/`, `POST /api/families/` |
| **Event** | In Progress | Full CRUD | `GET /api/events/`, `POST /api/events/` |
| **Place** | In Progress | Full CRUD | `GET /api/places/`, `POST /api/places/` |
| **Source** | In Progress | Full CRUD | `GET /api/sources/`, `POST /api/sources/` |
| **Citation** | In Progress | Full CRUD | `GET /api/citations/`, `POST /api/citations/` |
| **Repository** | In Progress | Full CRUD | `GET /api/repositories/`, `POST /api/repositories/` |
| **Note** | In Progress | Full CRUD | `GET /api/notes/`, `POST /api/notes/` |
| **Media** | Partial | Upload, Gallery | `GET /api/media/`, `POST /api/media/` |
| **Tag** | Basic | Listing | `GET /api/tags/` |
| **Blog Post** | Partial | Create, View | `GET /api/posts/` |

---

## API Client Architecture

### Base API Client (`lib/api/client.ts`)

**Key Features:**
- Automatic token refresh on expiration
- Request/response interceptors
- Error handling with custom error types
- Concurrent request deduplication
- Supports GET, POST, PUT, DELETE, PATCH

**Implementation Pattern:**
```typescript
export class ApiClient {
  private baseUrl: string
  private isRefreshing: boolean
  private refreshPromise: Promise<string | null> | null

  private async getValidAccessToken(): Promise<string | null>
  private async refreshAccessToken(): Promise<string | null>
  
  async get<T>(endpoint: string, options?: ApiRequestOptions): Promise<T>
  async post<T>(endpoint: string, data?: any, options?: ApiRequestOptions): Promise<T>
  async put<T>(endpoint: string, data?: any, options?: ApiRequestOptions): Promise<T>
  async delete<T>(endpoint: string, options?: ApiRequestOptions): Promise<T>
}
```

### Domain-Specific API Modules

Each data type has dedicated API methods:

**Example: Events API** (`lib/api/events.ts`)
```typescript
export const EVENT_TYPES = ['Birth', 'Death', 'Marriage', ...]

export async function getEvents(): Promise<ApiResponse<Event[]>>
export async function getEvent(handle: string): Promise<ApiResponse<Event>>
export async function createEvent(data: Partial<Event>): Promise<ApiResponse<Event>>
export async function updateEvent(handle: string, data: Partial<Event>): Promise<ApiResponse<Event>>
export async function deleteEvent(handle: string): Promise<ApiResponse<void>>

export function formatEventDate(event: Event): string
export function getEventTypeInfo(type: string): { label: string; icon: string }
```

Similar patterns for: Places, Sources, Citations, Repositories, Notes

---

## Custom Hooks

### Data Fetching Hooks

All hooks follow React Query patterns with loading/error states:

```typescript
// hooks/use-people.ts
export function usePeople(options?: UseQueryOptions<Person[]>) {
  return useQuery({
    queryKey: ['people'],
    queryFn: () => getPeople(),
    ...options,
  })
}

// hooks/use-events.ts
export function useEvents(filters?: EventFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () => getEvents(filters),
  })
}

// hooks/use-event.ts
export function useEvent(handle: string) {
  return useQuery({
    queryKey: ['event', handle],
    queryFn: () => getEvent(handle),
  })
}
```

### Authentication Hook

```typescript
// Provides auth state and functions
export function useAuth() {
  const { user, isAuthenticated, isLoading } = useContext(AuthContext)
  return { user, isAuthenticated, isLoading, login, logout }
}
```

### Mutation Hooks

```typescript
// Create/Update/Delete operations
export function useCreateEvent() {
  return useMutation({
    mutationFn: (data: Partial<Event>) => createEvent(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}
```

---

## Type System

### Core Types (`types/models.ts`)

**Base Interface:**
```typescript
export interface GrampsObject {
  gramps_id: string
  handle: string
  change: number
  private?: boolean
  tags?: Tag[]
}
```

**Specific Models:**
- `Person` - Extends GrampsObject, includes names, events, attributes
- `Family` - Extends GrampsObject, relationships between people
- `Event` - Extends GrampsObject, dates, places, types
- `Place` - Extends GrampsObject, coordinates, hierarchy
- `Source` - Extends GrampsObject, citations, repositories
- `Citation` - Extends GrampsObject, source references
- `Repository` - Extends GrampsObject, source locations
- `Note` - Extends GrampsObject, text content
- `Media` - Extends GrampsObject, file references, metadata

### API Response Types (`types/api.ts`)

```typescript
export interface ApiResponse<T> {
  data: T
  status: number
  headers: Record<string, string>
}

export interface ApiError {
  error: true
  message: string
  status: number
  code?: string
}

export interface ApiRequestOptions {
  headers?: Record<string, string>
  params?: Record<string, any>
  timeout?: number
}
```

---

## Configuration Files

### `next.config.ts`

**Key Settings:**
- React Strict Mode: Enabled
- Image Optimization: AVIF and WebP formats
- Webpack Config: Crypto fallback disabled for browser
- Security Headers: Frame options, content-type, XSS protection
- API URL: `http://localhost:5555` (development), overridable via env

### `tsconfig.json`

**Compiler Options:**
- Target: ES2020
- Strict Mode: Fully enabled
- Module Resolution: "bundler" (Next.js optimized)
- Path Aliases: Configured for clean imports (@/components, @/lib, etc.)
- No Unused Variables: Enforced

### `tailwind.config.ts`

**Features:**
- Dark Mode: CSS class-based
- Custom Colors: Gramps-specific (boy/girl colors, map markers)
- Font Families: Inter (sans), CommitMono (heading), EB Garamond (serif)
- CSS Variables: HSL-based for theme flexibility

### `components.json` (shadcn/ui)

**Configuration:**
- Style: "new-york"
- Framework: React Server Components enabled
- Base Color: Stone
- Aliases configured for clean imports

### `eslint.rc.json`

**Rules:**
- Extends: Next.js core rules + TypeScript rules
- Strict: No unused variables/parameters
- Warnings: Explicit `any` types discouraged

---

## Package Management

### `package.json` Structure

**Scripts:**
```json
{
  "dev": "next dev --port 3000",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit",
  "format": "prettier --write ...",
  "test": "vitest",
  "test:e2e": "playwright test"
}
```

**Dependencies:** ~15 production packages
**Dev Dependencies:** ~20 development packages
**Node Engine:** >= 20.0.0

### Lint-Staged Configuration

Pre-commit hooks:
- ESLint + Prettier for TypeScript/JavaScript files
- Prettier for JSON, Markdown, CSS files

---

## Entry Points & Pages

### Page Structure

**Authentication Routes** (`app/(auth)/`)
- Login page
- Register page
- Password reset
- OAuth callback

**Main App Routes** (`app/(main)/`)

1. **Home Dashboard** - Overview, recent items, statistics
2. **People Management** - List, detail, create, edit, delete person records
3. **Families** - Family relationships, family tree connections
4. **Events** - Life events (birth, death, marriage, etc.)
5. **Places** - Geographic locations with map integration
6. **Sources** - Bibliography and source citations
7. **Citations** - Specific citations to sources
8. **Repositories** - Library/archive locations
9. **Notes** - Free-form notes for any record
10. **Media** - Photo gallery and document management
11. **Maps** - Interactive map with event/place visualization
12. **Charts** - Pedigree, descendant, fan, hourglass charts
13. **Tree** - Family tree visualization
14. **Blog** - Family history blog posts
15. **DNA** - DNA match and chromosome data
16. **Chat** - AI assistant chat
17. **Search** - Full-text search across all records
18. **Settings** - User preferences
19. **Tasks** - To-do management
20. **Export** - Data export (GEDCOM, CSV, etc.)

---

## Build & Development

### Development Environment

```bash
npm install              # Install dependencies
npm run dev              # Start dev server on localhost:3000
npm run typecheck        # Type checking
npm run lint             # Run ESLint
npm run format           # Auto-format code
npm run test             # Run unit tests
npm run test:e2e         # Run E2E tests
```

### Production Build

```bash
npm run build            # Build for production
npm start                # Start production server
```

### Performance Optimizations

- Next.js Image component for optimization
- Code splitting per route
- Lazy loading for charts and maps
- React Query caching strategies
- Service Worker ready (PWA capable)

---

## Testing Infrastructure

### Test Files Organization

```
tests/
├── e2e/                 # Playwright tests (configured)
│   ├── auth.spec.ts
│   ├── people.spec.ts
│   ├── families.spec.ts
│   └── ...
├── integration/         # Integration tests
│   └── api.test.ts
└── unit/                # Vitest unit tests
    ├── lib/
    ├── hooks/
    └── components/
```

### Testing Tools

- **Vitest** - Unit testing framework
- **Playwright** - E2E testing framework
- **React Testing Library** - Component testing utilities
- **@testing-library/user-event** - User interaction simulation

### Test Configuration

- Coverage tracking enabled (v8 backend)
- UI dashboard available (`npm run test:ui`)
- Coverage reports available (`npm run test:coverage`)

---

## Internationalization (i18n)

### Current Status

- **Framework**: next-intl (not yet fully implemented)
- **Coverage**: English only (currently)
- **Target**: 50+ languages (from original app)
- **Location**: `public/locales/` for translation files

### Implementation Plan

1. Configure next-intl for Next.js 15
2. Migrate existing language files from original app
3. Implement language switcher UI component
4. Add RTL language support (Arabic, Hebrew)
5. Translation file validation scripts

---

## Authentication & Security

### Authentication System

**Token Management** (`lib/auth/tokens.ts`)

```typescript
export function getAccessToken(): string | null
export function getRefreshToken(): string | null
export function storeAuthTokens(accessToken: string, refreshToken: string, expiresIn: number): void
export function isTokenExpired(token: string): boolean
export function logout(): void
```

**Features:**
- JWT-based authentication
- Automatic token refresh (15-minute expiry)
- Secure storage in localStorage with validation
- OIDC support ready
- Role-based access control (Owner, Editor, Contributor, Member)

### Security Headers

```typescript
// Set via next.config.ts
- X-Frame-Options: SAMEORIGIN
- X-Content-Type-Options: nosniff
- X-XSS-Protection: 1; mode=block
- Referrer-Policy: strict-origin-when-cross-origin
```

---

## Performance Considerations

### Current Optimizations

1. **Code Splitting**: Per-route splitting via Next.js
2. **Image Optimization**: Next.js Image component
3. **Lazy Loading**: Dynamic imports for charts/maps
4. **Caching Strategy**: React Query with 1-minute stale time
5. **CSS**: Tailwind's purge optimizes production bundles
6. **TypeScript**: Strict mode catches errors early

### Planned Optimizations

1. Virtual scrolling for large lists
2. Service Worker for offline support
3. Database-level pagination
4. Chart performance optimization for 1000+ people
5. Route prefetching
6. Bundle size optimization analysis

---

## Backend Integration

### API Endpoints (Gramps Web API)

**Base URL:** `http://localhost:5555` (dev), configurable via env

**Data Endpoints:**
```
GET/POST   /api/people/           - People list and create
GET/PUT    /api/people/{handle}   - Get/update person
GET/POST   /api/families/         - Families
GET/POST   /api/events/           - Events
GET/POST   /api/places/           - Places
GET/POST   /api/sources/          - Sources
GET/POST   /api/citations/        - Citations
GET/POST   /api/repositories/     - Repositories
GET/POST   /api/notes/            - Notes
GET/POST   /api/media/            - Media/photos
GET        /api/tags/             - Tags
```

**Auth Endpoints:**
```
POST       /api/token/            - Login
POST       /api/token/refresh/    - Refresh token
POST       /api/logout/           - Logout
```

### API Requirements

- Gramps Web API version >= 3.3.0
- REST API with standard HTTP methods
- JSON request/response format
- JWT token authentication
- Pagination support (limit/offset)
- Filtering/search support

---

## Original Gramps-Web Reference

The original `gramps-web/` directory contains:

**Technology Stack:**
- **Framework**: LitElement (Web Components)
- **Build**: Rollup with Open WC configuration
- **Language**: Vanilla JavaScript (ES modules)
- **Testing**: Web Test Runner
- **Components**: Material Web Components (MWC)
- **Charts**: D3.js (same as refactor)
- **Maps**: MapLibre GL (same as refactor)

**Key Files:**
- `src/GrampsJs.js` - Main application component
- `src/api.js` - API client (21KB, comprehensive)
- `src/GrampsJsViewXxx.js` - View components for each data type
- `src/components/` - 169 reusable components
- `lang/` - 50+ language translation files

**Why Refactoring:**
1. Modern React ecosystem has better tooling
2. TypeScript for type safety
3. React Query for data management
4. Tailwind CSS for styling (vs Material Design)
5. shadcn/ui for component library
6. Better developer experience

---

## Project Status

### Completion Metrics

| Area | Status | % Complete |
|------|--------|-----------|
| **Core Refactoring** | In Progress | 67-75% |
| **Data Types** | Partial | 50% (People, Families complete; others started) |
| **Testing** | Not Started | 0% |
| **i18n** | Not Started | 0% |
| **Type Safety** | Complete | 100% |
| **Auth/Security** | Complete | 100% |
| **UI/Components** | Complete | 90% |
| **API Integration** | Partial | 60% |

### Major Components Completed

1. Authentication system (login, token refresh, protected routes)
2. Base API client with interceptors and error handling
3. UI component library (shadcn/ui integration)
4. Layout components (header, sidebar, navigation)
5. People management (list, detail, create, edit)
6. Families management (list, detail, create, edit)
7. Charts infrastructure (D3.js setup)
8. Maps integration (MapLibre GL)
9. Form validation (Zod schemas)
10. Type definitions for core data models

### Known Gaps

1. Events, Places, Sources - Only partially implemented
2. Citations, Repositories, Notes - Only partially implemented
3. Internationalization - Not yet implemented
4. Testing (E2E and Unit) - Infrastructure set up, tests not written
5. Advanced charts - Infrastructure ready, implementations needed
6. Media upload - Partial implementation
7. Blog feature - Only stubs created
8. DNA features - Stubs only
9. Export functionality - Not implemented
10. Performance optimization - Not yet done

---

## Recommended Next Steps

### Immediate Priorities (Next 1-2 weeks)

1. **Complete Critical Data Types** (Events, Places, Sources)
   - Finish API client methods
   - Create list/detail/form pages
   - Implement CRUD operations
   - Add validation schemas

2. **Set Up Testing Infrastructure**
   - Configure Vitest for unit tests
   - Configure Playwright for E2E tests
   - Write critical path tests

3. **Implement i18n**
   - Configure next-intl
   - Migrate language files
   - Add language switcher

### Medium-Term (Weeks 3-4)

1. Complete remaining data types (Repositories, Notes)
2. Implement advanced charts (Descendant, Relationship, Hourglass)
3. Enhance media management (gallery, lightbox, upload)
4. Add export functionality (GEDCOM, CSV, PDF)

### Long-Term (Weeks 5+)

1. Performance optimization (virtual scrolling, lazy loading)
2. Component documentation
3. Accessibility audit and fixes
4. Security audit and hardening
5. Progressive Web App (PWA) features
6. Production deployment

---

## Development Guidelines

### Code Organization Principles

1. **Colocation**: Keep related files together
2. **Type Safety**: TypeScript strict mode everywhere
3. **Composition**: Small, reusable components
4. **Testing**: Write tests for business logic
5. **Documentation**: JSDoc comments for public APIs

### Component Pattern

```typescript
// components/feature/my-component.tsx
'use client'  // Client-side component if needed

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useMyData } from '@/hooks/use-my-data'
import type { MyProps } from '@/types/my-types'

/**
 * MyComponent description
 */
export function MyComponent({ prop1, prop2 }: MyProps) {
  const { data, isLoading } = useMyData()
  
  return (
    <div>
      {isLoading ? <div>Loading...</div> : <div>{data}</div>}
    </div>
  )
}
```

### Naming Conventions

- **Components**: PascalCase (MyComponent)
- **Hooks**: camelCase with `use` prefix (useMyHook)
- **Files**: kebab-case (my-component.tsx)
- **Types**: PascalCase (MyType, MyInterface)
- **Constants**: UPPER_SNAKE_CASE (MY_CONSTANT)

---

## Resources

### Documentation
- Next.js Docs: https://nextjs.org/docs
- React Docs: https://react.dev
- TypeScript Docs: https://www.typescriptlang.org/docs
- Tailwind CSS: https://tailwindcss.com/docs
- shadcn/ui: https://ui.shadcn.com

### Project Files
- Main Plan: `/Users/vova/gramps-web-next/REFACTOR_REINFORCEMENT_PLAN.md`
- Original Repo: `/Users/vova/gramps-web/`
- API Repo: `/Users/vova/gramps-web-api/`

### Team Communication
- Issue Tracking: GitHub Projects
- Code Reviews: GitHub Pull Requests
- Documentation: This overview + inline comments

---

**Document Version:** 1.0  
**Last Updated:** November 6, 2025  
**Status:** Comprehensive Overview Complete
