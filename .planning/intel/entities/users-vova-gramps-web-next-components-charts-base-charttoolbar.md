---
path: /Users/vova/gramps-web-next/components/charts/base/ChartToolbar.tsx
type: component
updated: 2026-01-30
status: active
---

# ChartToolbar.tsx

## Purpose

Floating toolbar component for chart/tree views that provides zoom, fit-to-screen, and reset controls. Positioned absolutely in the bottom-right corner of its container.

## Exports

- `ChartToolbar` — React component rendering a vertical toolbar with zoom in, zoom out, fit-to-screen, and reset buttons

## Dependencies

- `react` (useState — imported but unused)
- `lucide-react` (ZoomIn, ZoomOut, Maximize2, RotateCcw, Download, Printer — last two imported but unused)
- [[button]] `@/components/ui/button`
- [[dropdown-menu]] `@/components/ui/dropdown-menu` (imported but unused)
- [[separator]] `@/components/ui/separator` (imported but unused)

## Used By

TBD

## Notes

- Props interface defines `onExportFullTree`, `onExportVisible`, and `onPrint` callbacks but they are not destructured or used in the component — likely planned for future export/print functionality
- Several imports (useState, Download, Printer, DropdownMenu components, Separator) are unused, suggesting incomplete implementation