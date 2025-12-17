# Gramps Web Next.js Refactoring Project

## 🎯 Project Objective
Refactor the legacy gramps-web codebase (located in `/gramps-web/` folder) into a modern Next.js application while maintaining 100% feature parity and the same user flow.

## 🏗️ Architecture

### Backend
- **API Server:** Running at `http://localhost:5000`
- **API Documentation:** `http://localhost:5000/docs`
- **Authentication:** JWT-based with owner/owner credentials
- **Database:** Gramps genealogy database

### Frontend (This Project)
- **Framework:** Next.js 14 with App Router
- **UI:** Tailwind CSS + shadcn/ui components
- **State:** React Query + Context API
- **Port:** 3000 (`http://localhost:3000`)

## 📂 Project Structure
```
/gramps-web-next/
├── app/(main)/        # Main application routes
│   ├── home/         # Dashboard with statistics
│   ├── blog/         # Blog posts
│   ├── people/       # Person management (Lists entry point)
│   ├── families/     # Family relationships
│   ├── events/       # Event tracking
│   ├── places/       # Location management
│   ├── sources/      # Source documents
│   ├── citations/    # Citation references
│   ├── repositories/ # Repository management
│   ├── notes/        # Notes system
│   ├── media/        # Media gallery
│   ├── map/          # Map view
│   ├── tree/         # Family tree visualization
│   ├── dna/          # DNA analysis
│   ├── chat/         # Chat feature (if permitted)
│   ├── recent/       # History/Recent changes
│   ├── bookmarks/    # Bookmarked items
│   ├── tasks/        # Task management
│   ├── export/       # Export functionality
│   ├── reports/      # Reports generation
│   ├── revisions/    # Revision history (if permitted)
│   └── search/       # Global search (accessed via header)
├── components/
│   ├── ui/           # shadcn/ui components
│   ├── forms/        # Form components
│   └── entity/       # Entity managers
├── lib/
│   └── api/          # API client layer
├── hooks/            # Custom React hooks
└── types/            # TypeScript definitions
```

## 🔑 Key Features to Maintain

### Navigation Structure (Must Match gramps-web)
**Main Menu:**
- Home Page
- Blog
- Lists (groups all entity types)
- Map
- Family Tree
- DNA
- Chat (if permission)
---
- History (recent changes)
- Bookmarks
- Tasks
- Export
- Reports
- Revisions (if permission)

**Header:**
- Search icon (leads to global search)
- User menu (contains settings & logout)

### Core Functionality
1. **Authentication:** Login/logout with JWT tokens
2. **Home Dashboard:**
   - Set home person (dropdown selector)
   - Latest blog posts
   - Today's anniversaries
   - Statistics (object counts)
   - Recently changed objects
3. **CRUD Operations:** Full create, read, update, delete for all entities
4. **Entity Relationships:** Citations, notes, media, tags, attributes, URLs
5. **Global Search:** Cross-entity search with filters and pagination
6. **Data Visualization:** Tree views, maps, charts

### API Integration Pattern
```typescript
// Always use apiClient from lib/api/client.ts
import { apiClient } from '@/lib/api/client'

// API calls follow this pattern:
const response = await apiClient.get<Type>('/api/endpoint/')
if ('data' in response) {
  return response.data
}
```

### Important API Details
- **Base URL:** `http://localhost:5000`
- **Auth Header:** `Authorization: Bearer <token>`
- **Profile Parameter:** Use `profile=self` for basic data
- **Name Fields:** API returns names in `primary_name.first_name` and `primary_name.surname_list[0].surname`

## 📊 Current Progress (~65% Complete)

### ✅ Completed
- Phase 1: Core infrastructure (authentication, routing, layouts)
- Phase 2: Core entities (people, families, events, places)
- Phase 3: Supporting entities (sources, citations, repositories, notes)
- Phase 4: Cross-entity features (entity managers, global search)

### 🚧 Remaining
- Phase 5: Testing & quality assurance
- Phase 6: Internationalization
- Phase 7: Polish & production readiness

## 🛠️ Development Workflow

### Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Backend should be running at port 5000
```

### Testing
1. Login at `/login` with `owner/owner`
2. Navigate to `/home` for dashboard
3. Test CRUD operations on each entity type
4. Verify search functionality at `/search`

## ⚠️ Critical Notes

1. **Authentication Required:** Most API calls need JWT token
2. **Data Structure:** API returns complex nested structures - handle both direct properties and nested ones
3. **Person Names:** Check multiple locations: `name_given`, `primary_name.first_name`, `profile.name_given`
4. **File Operations:** Always use dedicated tools (Read, Edit, Write) not bash commands
5. **Component Reuse:** Use existing entity managers and form components

## 🎨 UI Patterns

### Forms
- React Hook Form with Zod validation
- Toast notifications for feedback
- Loading states with skeleton loaders
- Cancel/save button pattern

### Lists
- Table components with sorting
- Pagination with page size options
- Search/filter capabilities
- Bulk actions where applicable

### Detail Pages
- Tabs for different data sections
- Entity managers for relationships
- Edit/delete actions in header
- Breadcrumb navigation

## 📝 Next Tasks Priority
1. Complete any missing CRUD operations
2. Fix any broken navigation flows
3. Ensure all entity relationships work
4. Add missing UI features from original gramps-web
5. Test end-to-end user workflows

## 🔗 Reference
- Original codebase: `/gramps-web/` folder
- Backend API docs: `http://localhost:5000/docs`
- Session summaries: `SESSION_SUMMARY.md`
- Phase completion reports: `PHASE_*_COMPLETE.md`

---
*This document provides context for AI assistants working on the Gramps Web Next.js refactoring project.*