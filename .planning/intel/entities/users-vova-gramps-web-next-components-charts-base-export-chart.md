---
path: /Users/vova/gramps-web-next/components/charts/base/export-chart.ts
type: util
updated: 2026-01-30
status: active
---

# export-chart.ts

## Purpose

Provides utilities for exporting SVG-based chart components to PNG images and printing them. Handles full-tree capture by adjusting SVG viewBox to content bounds, optional title/subtitle overlays, and high-resolution output.

## Exports

- **ExportOptions** — Interface defining export configuration (element, filename, fullTree, includeTitle, title, subtitle)
- **exportChartToPng(options: ExportOptions): Promise<void>** — Exports a chart container's SVG to a downloadable PNG image with optional full-tree capture and title overlay
- **printChart** — Opens a print dialog for the chart content

## Dependencies

- `html-to-image` (external) — Used for `toPng` conversion of DOM elements to PNG data URLs

## Used By

TBD

## Notes

- Expects SVG elements to contain a `#chart-content` group for full-tree bounding box calculation
- Export resolution is capped at 4000px in either dimension
- Temporarily mutates SVG viewBox/width/height attributes during export and restores them after