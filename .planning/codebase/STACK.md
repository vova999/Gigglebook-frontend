# Technology Stack

**Analysis Date:** 2026-02-03

## Languages

**Primary:**
- TypeScript 5.7.2 - Core application language for frontend application
- JavaScript (ES2020) - Build scripts, configuration

**Secondary:**
- CSS 3 - Styling via Tailwind CSS
- HTML 5 - Semantic markup via JSX/TSX

## Runtime

**Environment:**
- Node.js >= 20.0.0 (required per `engines` field in package.json)

**Package Manager:**
- npm (npm 10+, based on Node 20)
- Lockfile: `package-lock.json` (committed)

## Frameworks

**Core:**
- Next.js 15.1.6 - React-based full-stack framework with App Router
  - Used for: Server/client components, routing, image optimization, headers/redirects
  - Config: `next.config.ts`
  - Entry point: `app/layout.tsx`

**UI & Components:**
- React 18.3.1 - Component framework
- Radix UI component library (multiple packages, versions 1.x-2.x):
  - `@radix-ui/react-accordion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`
  - `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-slider`
  - `@radix-ui/react-checkbox`, `@radix-ui/react-radio-group`, `@radix-ui/react-avatar`
  - `@radix-ui/react-label`, `@radix-ui/react-popover`, `@radix-ui/react-icons`
  - Used for: Accessible, unstyled component primitives
- Lucide React 0.468.0 - Icon library (SVG icons)
- Sonner 1.7.1 - Toast notification system

**Styling:**
- Tailwind CSS 3.4.17 - Utility-first CSS framework
  - Config: `tailwind.config.ts`
  - Plugin: `prettier-plugin-tailwindcss` for class sorting
- PostCSS 8.4.49 - CSS processing
  - Config: `postcss.config.mjs`

**Forms & Validation:**
- React Hook Form 7.65.0 - Performant form state management
- Zod 3.25.76 - TypeScript-first schema validation
- `@hookform/resolvers` 3.10.0 - Integration layer for validation schemas

**Data Fetching & State:**
- TanStack React Query 5.62.11 - Server state management and caching
  - `@tanstack/react-query-devtools` 5.62.11 - Development tools
  - Config: Configured in `app/providers.tsx` with staleTime: 1min, gcTime: 5min

**Visualization & Maps:**
- D3.js 7.9.0 and D3 modules (d3-array, d3-axis, d3-hierarchy, d3-scale, d3-scale-chromatic, d3-selection, d3-shape, d3-zoom) - Data-driven visualization
  - Used for: Tree/genealogy visualization, charts
  - Types: `@types/d3` 7.4.3
- MapLibre GL 4.7.1 - Open-source map library
- React Map GL 7.1.7 - React wrapper for MapLibre GL

**Other Utilities:**
- Date-fns 4.1.0 - Date manipulation and formatting
- JWT-decode 4.0.0 - JWT token parsing for authentication
- Class Variance Authority 0.7.1 - CSS class generation utility
- clsx 2.1.1 - Conditional className utility
- Tailwind Merge 2.6.0 - Merge Tailwind class names intelligently
- tailwindcss-animate 1.0.7 - Animation utilities for Tailwind
- cmdk 1.0.4 - Command menu component
- React Day Picker 9.11.1 - Headless date picker
- `@hpcc-js/wasm` 2.28.0 - WebAssembly module for graph layout

## Development & Build Tools

**Testing:**
- Vitest - Test framework (configured in package.json scripts)
- Playwright - E2E testing framework

**Code Quality:**
- ESLint 9.18.0 - JavaScript/TypeScript linting
  - Config: `.eslintrc.json`
  - Extends: `next/core-web-vitals`, `next/typescript`
- Prettier 3.4.2 - Code formatting
  - Config: `.prettierrc.json`
  - Settings: 2-space indent, single quotes, 100-char line width, trailing commas

**Type Checking:**
- TypeScript 5.7.2 - Static type checking (strict mode enabled)
  - Config: `tsconfig.json`
  - Path aliases configured for `@/*`, `@/components/*`, `@/lib/*`, `@/hooks/*`, `@/types/*`, `@/styles/*`, `@/contexts/*`, `@/app/*`

**Git Hooks:**
- Husky - Git hooks management
- lint-staged - Pre-commit linting/formatting

**Build:**
- Next.js built-in webpack bundler
- Autoprefixer 10.4.20 - CSS vendor prefixing

## Key Dependencies Analysis

**Critical (Core functionality):**
- `next`, `react`, `react-dom` - Application framework
- `@tanstack/react-query` - State management for API data
- `zod` - Data validation for forms and API responses
- `react-hook-form` - Form handling

**Infrastructure:**
- `@radix-ui/*` - UI component primitives (extensively used)
- `tailwindcss` - Styling system
- `d3*` - Genealogy tree visualization

**Data Visualization:**
- `d3-hierarchy` - Tree layout algorithms
- `d3-zoom`, `d3-selection` - Interactive visualization
- `maplibre-gl` - Geographic mapping
- `react-map-gl` - React integration for maps

**Authentication:**
- `jwt-decode` - Token parsing for JWT-based auth

## Configuration

**Environment:**
- `.env.local` file (git-ignored)
- `NEXT_PUBLIC_API_URL` - Backend API endpoint (required, defaults to `http://localhost:5555`)
  - Set in `.env.local` for environment-specific overrides
  - Exposed to browser via `NEXT_PUBLIC_` prefix
  - Used throughout API client code in `lib/api/client.ts`

**Build:**
- `next.config.ts` - Next.js configuration:
  - React Strict Mode enabled
  - Image optimization enabled (avif, webp formats)
  - Remote image patterns allowed (protocol: https, hostname: **)
  - Security headers configured (X-Frame-Options, X-Content-Type-Options, X-XSS-Protection, Referrer-Policy)
  - Webpack fallback for crypto module disabled on client

## Platform Requirements

**Development:**
- Node.js 20+ (required)
- npm or compatible package manager
- TypeScript knowledge (strict mode enabled)
- Modern browser with ES2020 support

**Production:**
- Node.js 20+ runtime
- Backend: Gramps Web API (version >= 3.3.0 per `lib/constants.ts`)
- Environment variable: `NEXT_PUBLIC_API_URL` must point to running Gramps backend
- Static hosting capable of serving Next.js build output or Node.js runtime

---

*Stack analysis: 2026-02-03*
