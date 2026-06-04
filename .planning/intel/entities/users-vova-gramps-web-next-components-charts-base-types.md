---
path: /Users/vova/gramps-web-next/components/charts/base/types.ts
type: model
updated: 2026-01-30
status: active
---

# types.ts

## Purpose

Defines shared TypeScript interfaces and constants for the genealogy chart system. Provides type definitions for person data, tree nodes, chart dimensions, and rendering configuration.

## Exports

- `PersonNode` — Interface for raw person data from Gramps backend (name, birth/death, gender, media, family references)
- `TreeNode` — Interface for a person positioned in a tree hierarchy, extends PersonNode with layout coordinates and D3 hierarchy fields
- `ChartDimensions` — Interface for box sizing, gaps, padding, and image dimensions used in chart layout
- `TreeSettings` — Interface for user-configurable chart settings (generation limits, name format, color scheme)
- `BaseChartProps` — Interface for common props shared by all chart components (personId, onPersonSelect, settings)
- `TreeDirection` — Union type for tree orientation: `'LTR' | 'RTL' | 'vertical' | 'radial'`
- `TreeLayout` — Interface for computed tree layout containing root, nodes array, and links array
- `GENDER_COLORS` — Color constants mapping gender to hex colors (male=blue, female=pink, unknown=gray)
- `DEFAULT_DIMENSIONS` — Default `ChartDimensions` values (190×90 boxes, 30px horizontal gap)
- `DESCENDANT_DIMENSIONS` — Variant dimensions for descendant trees (wider 60px horizontal gap)

## Dependencies

None

## Used By

TBD

## Notes

- `PersonNode.gender` uses numeric encoding: 0 = female, 1 = male
- `TreeNode` includes D3-specific fields (`_children`, `x`, `y`, `depth`, `parent`) for use with d3-hierarchy
- `DESCENDANT_DIMENSIONS` spreads `DEFAULT_DIMENSIONS` and overrides only `gapX`