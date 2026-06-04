---
path: /Users/vova/gramps-web-next/app/(main)/tree/page.tsx
type: component
updated: 2026-01-30
status: active
---

# page.tsx

## Purpose

Main tree visualization page that allows users to view genealogical data through multiple chart types (ancestor, descendant, hourglass, relationship, fan). Manages person selection, navigation history (back/forward/home), URL synchronization, and tree settings.

## Exports

- `default` (TreePage) — Page component rendering tabbed tree views with controls, navigation history, and settings dialog
- `TreeView` — Type union of available view modes: `'ancestor' | 'descendant' | 'hourglass' | 'relationship' | 'fan'`

## Dependencies

- `react` (useState, useEffect)
- `next/navigation` (useSearchParams)
- [[tabs]] @/components/ui/tabs
- [[AncestorTree]] @/components/charts/ancestor/AncestorTree
- [[DescendantTree]] @/components/charts/descendant/DescendantTree
- [[RelationshipGraph]] @/components/charts/relationship/RelationshipGraph
- [[TreeControls]] ./components/TreeControls
- [[TreeSettings]] ./components/TreeSettings
- [[tokens]] @/lib/auth/tokens (getHomePerson, setHomePerson)

## Used By

TBD

## Notes

- Uses `window.history.pushState` for URL updates without full navigation, keeping person and view params in sync
- Navigation history is capped at 100 entries to prevent unbounded memory growth
- Initial person is resolved from URL `?person=` param, falling back to stored home person via `getHomePerson()`