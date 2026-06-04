---
path: /Users/vova/gramps-web-next/components/charts/base/PersonPopup.tsx
type: component
updated: 2026-01-30
status: active
---

# PersonPopup.tsx

## Purpose

Renders a fixed-position popup card displaying a person's details (photo, name, birth/death dates, Gramps ID) when clicking on a person node in a chart. Provides actions to navigate to the person's profile or set them as the chart root.

## Exports

- **PersonPopupData** — Interface defining the shape of person data shown in the popup (grampsId, name, birth, death, gender, imageUrl)
- **PersonPopup** — React component that renders the positioned popup card with person info, close-on-escape/click-outside behavior, and action buttons

## Dependencies

- react
- lucide-react (X, User icons)
- [[button]] (`@/components/ui/button`)
- [[card]] (`@/components/ui/card`)
- next/link

## Used By

TBD

## Notes

- Uses fixed positioning based on passed `position` prop with `translate(-50%, 10px)` to center below the click point
- Registers global keydown (Escape) and mousedown (click outside) listeners for dismissal
- The `onSetAsRoot` callback is optional, allowing charts to optionally support re-rooting from the popup