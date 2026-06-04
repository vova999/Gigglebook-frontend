---
path: /Users/vova/gramps-web-next/app/(main)/tree/components/TreeControls.tsx
type: component
updated: 2026-01-30
status: active
---

# TreeControls.tsx

## Purpose

Renders a floating toolbar for the tree view with navigation controls (back, forward, home), a person search selector, a link to person details, and an optional settings button.

## Exports

- `TreeControls` — React component providing tree navigation and person search controls

## Dependencies

- `lucide-react` (Home, ChevronLeft, ChevronRight, Settings, User icons)
- `next/link`
- [[button]] (`@/components/ui/button`)
- [[person-selector]] (`@/components/forms/person-selector`)

## Used By

TBD

## Notes

- Positioned absolutely (`absolute top-4 left-4 z-20`), expects a relative-positioned parent container.
- `onPersonSearch` and `onSettings` are optional; their UI elements render conditionally.
- Uses `useGrampsId={true}` on PersonSelector, meaning selection works with Gramps IDs rather than handles.