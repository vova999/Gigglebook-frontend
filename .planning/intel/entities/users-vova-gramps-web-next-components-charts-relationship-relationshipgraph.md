---
path: /Users/vova/gramps-web-next/components/charts/relationship/RelationshipGraph.tsx
type: component
updated: 2026-01-30
status: active
---

# RelationshipGraph.tsx

## Purpose

Renders an interactive relationship graph between two people in a family tree using Graphviz (DOT layout) and D3 for SVG rendering. Displays person nodes connected through marriage nodes with spouse/child edges, supporting zoom, pan, popups, and export.

## Exports

- `RelationshipGraph` — Memoized React component that takes `BaseChartProps` and renders a Graphviz-based relationship graph with toolbar controls, person popups, and export/print support.

## Dependencies

- `react` (useRef, useEffect, useState, memo)
- `d3` — SVG manipulation, zoom behavior
- `@hpcc-js/wasm` (Graphviz) — DOT graph layout engine
- [[types]] — BaseChartProps, PersonNode
- [[TreeSettings]] — getTreeSettings
- [[tree]] — getRelationshipPeople
- [[tree-builder]] — getPersonName
- [[render-person-box]] — renderPersonBoxFromPersonNode
- [[chart-styles]] — addSvgDefs, CHART_STYLES
- [[ChartToolbar]] — ChartToolbar component
- [[PersonPopup]] — PersonPopup component
- [[export-chart]] — exportChartToPng, printChart

## Used By

TBD

## Notes

- Uses `generateDOT` helper outside the component to build DOT notation for Graphviz layout, then replaces Graphviz-rendered nodes with custom SVG person boxes via D3.
- Marriage nodes are rendered as small point nodes connecting spouse pairs to their children.
- Center person is highlighted with a distinct fill color.