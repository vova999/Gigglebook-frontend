# Gramps Web Next

A modern Next.js frontend for genealogical research and family tree management.

[![Next.js](https://img.shields.io/badge/Next.js-15.1-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.3-blue)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Status](https://img.shields.io/badge/Status-In_Development-yellow)](https://github.com)

## 🎯 Project Status

**Current Progress:** 65-70% Complete | **Target Launch:** January 2026

```
Overall Progress: ████████████░░░░░░░░ 65%

✅ Infrastructure:     ████████████████████ 100%
🟡 Core Features:      █████████████░░░░░░░  65%
🟡 Advanced Features:  ████░░░░░░░░░░░░░░░░  20%
❌ Testing:            ░░░░░░░░░░░░░░░░░░░░   0%
❌ i18n:               ░░░░░░░░░░░░░░░░░░░░   0%
```

### Feature Status

| Entity Type | List | Detail | Create | Edit | Delete | Status |
|------------|------|--------|--------|------|--------|--------|
| Events | ✅ | ✅ | ✅ | ✅ | ✅ | Complete |
| Places | ✅ | ✅ | ✅ | ✅ | ✅ | Complete |
| People | ✅ | ✅ | 🟡 | 🟡 | ✅ | 70% (Mock data) |
| Families | ✅ | ✅ | ❌ | ❌ | ❌ | 40% |
| Sources | ✅ | ✅ | ❌ | ❌ | ❌ | 40% |
| Citations | ❌ | ❌ | ❌ | ❌ | ❌ | 0% |
| Repositories | ✅ | ✅ | ❌ | ❌ | ❌ | 40% |
| Notes | ✅ | ✅ | ❌ | ❌ | ❌ | 40% |
| Media | ✅ | ✅ | ❌ | ❌ | ❌ | 30% |

## 🚀 Quick Start

```bash
npm install
cp .env.example .env    # first time only — fill in the secrets
npm run dev             # starts everything, then opens on :3000
```

`npm run dev` runs [`scripts/dev.sh`](scripts/dev.sh), which starts the whole
application in the right order: Docker Desktop if the daemon is down, the
backend containers, a wait until both actually answer, and finally the Next.js
dev server with hot reload.

**Development runs a split stack** — backends in Docker, frontend on the host:

| | Where | Port |
|---|---|---|
| Frontend (hot reload) | host, `next dev` | 3000 |
| Gramps Web API | container | 5555 |
| vietfam-social | container | 8001 |
| Postgres · Redis · celery | containers | internal |

```bash
npm run dev            # everything (the one you want)
npm run stack:up       # backends only — for tests, curl, or dev:next
npm run dev:next       # bare `next dev`, assumes backends are already up
npm run stack:status   # what's up, what's answering
npm run stack:down     # stop the stack (volumes untouched)
```

### If the app loads but shows no data

Nine times out of ten the Docker daemon is down, so the UI renders empty with
no error at all — the frontend builds fine, it just has no API to call. Run
`npm run stack:status`; `npm run dev` fixes it on its own.

Two things worth knowing about port 3000:

- The compose `frontend` service publishes :3000 too, and carries
  `restart: always` — so it reappears every time Docker Desktop starts.
  `npm run dev` stops it before binding; nothing else does.
- That container is a **baked build with no source mounts**. If :3000 ever
  serves UI that ignores your edits, you're looking at the container, not your
  code.

Never run `npm run build` while the dev server is live — they share `.next`,
and the dev server then serves 503s for its own chunks until you
`rm -rf .next`.

## 📋 Development Plan

We have a comprehensive 10-week plan to complete all core features:

1. **[PLAN_SUMMARY.md](PLAN_SUMMARY.md)** - Executive summary (start here!)
2. **[CORE_FEATURES_COMPLETION_PLAN.md](CORE_FEATURES_COMPLETION_PLAN.md)** - Detailed implementation plan
3. **[QUICK_START_CHECKLIST.md](QUICK_START_CHECKLIST.md)** - Day-by-day task checklist
4. **[ROADMAP.md](ROADMAP.md)** - Visual timeline and milestones
5. **[REFACTORING_EVALUATION.md](REFACTORING_EVALUATION.md)** - Current status analysis

### Timeline Overview

```
Week 1-2:  Foundation & Shared Components
Week 3-4:  People & Families Complete
Week 5-6:  Sources, Citations, Notes, Media
Week 7:    Cross-Entity Features
Week 8:    Testing & Quality Assurance
Week 9:    Internationalization
Week 10:   Polish & Production Prep
```

## 🏗️ Tech Stack

### Frontend Framework
- **Next.js 15** - App Router, server components
- **React 18** - UI library
- **TypeScript 5.7** - Type safety (strict mode)

### UI & Styling
- **Tailwind CSS 3.4** - Utility-first CSS
- **Radix UI** - Headless components
- **shadcn/ui** - Component library
- **Lucide React** - Icons

### State Management
- **Zustand 5.0** - Global state
- **TanStack Query 5.6** - Data fetching & caching

### Forms
- **React Hook Form 7.6** - Form handling
- **Zod 3.2** - Schema validation

### Data Visualization
- **D3.js 7.9** - Charts and graphs
- **MapLibre GL 4.7** - Interactive maps

### Testing
- **Vitest 2.1** - Unit tests
- **Playwright 1.4** - E2E tests
- **Testing Library** - Component tests

## 📁 Project Structure

```
gramps-web-next/
├── app/                      # Next.js App Router
│   ├── (auth)/              # Authentication pages
│   ├── (main)/              # Protected routes (35+ pages)
│   │   ├── people/          # People management
│   │   ├── families/        # Family relationships
│   │   ├── events/          # Events (complete ✅)
│   │   ├── places/          # Places (complete ✅)
│   │   ├── sources/         # Sources
│   │   ├── citations/       # Citations
│   │   ├── repositories/    # Repositories
│   │   ├── notes/           # Notes
│   │   ├── media/           # Media files
│   │   └── ... (more)
│   ├── layout.tsx           # Root layout
│   └── providers.tsx        # Global providers
├── components/               # React components
│   ├── ui/                  # Base UI (19 components)
│   ├── layout/              # Navigation components
│   ├── charts/              # Visualization components
│   ├── maps/                # Map components
│   └── forms/               # Form components (to build)
├── hooks/                    # Custom React hooks (10+)
│   ├── use-people.ts
│   ├── use-families.ts
│   ├── use-events.ts
│   └── ... (more)
├── lib/                      # Utilities and helpers
│   ├── api/                 # API client modules
│   │   ├── client.ts        # Base API client
│   │   ├── events.ts        # Events API
│   │   ├── places.ts        # Places API
│   │   └── ... (more)
│   ├── auth/                # Authentication
│   │   └── tokens.ts        # JWT management
│   ├── schemas/             # Zod schemas (to build)
│   ├── constants.ts         # App constants
│   └── utils.ts             # Utility functions
├── types/                    # TypeScript definitions
│   ├── models.ts            # Gramps data models
│   └── api.ts               # API types
├── public/                   # Static assets
└── tests/                    # Test files
    ├── unit/
    ├── integration/
    └── e2e/
```

## 🛠️ Available Scripts

```bash
# Development  (see Quick Start — `dev` starts the backends too)
npm run dev              # Full stack: Docker services + dev server (port 3000)
npm run dev:next         # Frontend only, when backends are already up
npm run stack:up         # Backend containers only
npm run stack:status     # Stack health at a glance
npm run stack:down       # Stop the stack
npm run build           # Build for production (stop the dev server first)
npm start              # Start production server
npm run typecheck      # Check TypeScript types
npm run lint           # Lint code
npm run format         # Format code with Prettier

# Testing
npm run test           # Run unit tests
npm run test:ui        # Test UI (Vitest)
npm run test:coverage  # Coverage report
npm run test:e2e       # E2E tests (Playwright)
```

## 🔑 Key Features

### ✅ Complete
- Authentication (JWT tokens)
- Event management (full CRUD)
- Place management (full CRUD)
- Navigation and routing
- Dark mode support
- Responsive design

### 🟡 In Progress
- People management (forms using mock data)
- Families management (list/detail only)
- Sources, Citations, Repositories, Notes (partial)
- Media management (basic view)
- Search functionality (basic)

### ❌ To Build
- Complete CRUD for all entity types
- Cross-entity linking (citations, notes, media)
- Advanced charts and visualizations
- Testing (unit, integration, E2E)
- Internationalization (5+ languages)
- Export functionality
- Blog, Chat, DNA features

## 🎯 Next Steps

Follow the completion plan:

1. **Week 1-2:** Build shared components and API modules
2. **Week 3-4:** Complete People and Families CRUD
3. **Week 5-6:** Complete Sources, Citations, Notes, Media
4. **Week 7:** Add cross-entity features
5. **Week 8:** Write comprehensive tests
6. **Week 9:** Implement internationalization
7. **Week 10:** Polish and prepare for launch

See [QUICK_START_CHECKLIST.md](QUICK_START_CHECKLIST.md) for detailed daily tasks.

## 🌍 Environment Variables

Create a `.env.local` file:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5555

# Optional: Analytics, error tracking, etc.
```

## 📖 Documentation

- **[PLAN_SUMMARY.md](PLAN_SUMMARY.md)** - Start here! Executive summary
- **[CORE_FEATURES_COMPLETION_PLAN.md](CORE_FEATURES_COMPLETION_PLAN.md)** - Detailed plan
- **[QUICK_START_CHECKLIST.md](QUICK_START_CHECKLIST.md)** - Task checklist
- **[ROADMAP.md](ROADMAP.md)** - Timeline and milestones
- **[REFACTORING_EVALUATION.md](REFACTORING_EVALUATION.md)** - Status analysis

## 🤝 Contributing

1. Follow the completion plan phases
2. Use TypeScript strict mode
3. Write tests for new code
4. Follow existing patterns
5. Update documentation

## 📄 License

[AGPL License](LICENSE) - Same as original Gramps Web

## 🙏 Acknowledgments

This is a refactored version of [Gramps Web](https://github.com/gramps-project/gramps-web) by David M. Straub, modernized with Next.js, React, and TypeScript.

---

**Status:** In Active Development | **Target:** January 2026 | **Progress:** 65-70%

For questions or issues, see the planning documents above.
