---
path: /Users/vova/gramps-web-next/components/charts/base/render-person-box.ts
type: util
updated: 2026-01-30
status: active
---

# render-person-box.ts

## Purpose

Renders a styled person box in D3-based genealogy charts, including a photo or silhouette placeholder, name, dates, gender color strip, shadow, and click/double-click interaction handlers.

## Exports

- `RenderPersonBoxOptions` — Interface for configuring root styling, click, and double-click callbacks
- `renderPersonBox` — Function that appends a complete person card (rect, gender strip, photo, text) to a D3 selection given a `TreeNode`

## Dependencies

- d3 (external)
- [[types]] — `TreeNode`
- [[chart-styles]] — `CHART_STYLES`

## Used By

TBD

## Notes

- Gender is encoded as numeric values: 1 = male, 0 = female, other = unknown
- Root nodes receive distinct border styling via `isRoot` option
- Uses D3 SVG filter (`#card-shadow`) and clip-path (`#photo-clip`) references that must be defined elsewhere in the SVG