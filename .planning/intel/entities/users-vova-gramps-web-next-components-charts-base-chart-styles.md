---
path: /Users/vova/gramps-web-next/components/charts/base/chart-styles.ts
type: config
updated: 2026-01-30
status: active
---

# chart-styles.ts

## Purpose

Defines visual design tokens and shared SVG definitions for genealogy chart rendering, including gender colors, card styling, typography, node dimensions, and a helper to inject SVG defs (shadow filters, clip paths).

## Exports

- `GENDER_COLORS` — Color palette for male, female, and unknown genders
- `CARD_STYLES` — Card background, border, border radius, and shadow parameters
- `ROOT_HIGHLIGHT` — Amber border styling for the root/focus person node
- `CANVAS_BACKGROUND` — Warm parchment background color for the chart canvas
- `TYPOGRAPHY` — Font family, name, and date text styling constants
- `NODE_DIMENSIONS` — Box width/height, photo size, gaps, gender strip width, padding
- `SILHOUETTE_PATH` — SVG path string for a placeholder silhouette when no photo exists
- `CHART_STYLES` — Consolidated object re-exporting all style constants above
- `addSvgDefs(svg)` — Appends shared SVG `<defs>` (drop shadow filter, circular photo clip path) to an SVG selection

## Dependencies

- `d3` (external)

## Used By

TBD