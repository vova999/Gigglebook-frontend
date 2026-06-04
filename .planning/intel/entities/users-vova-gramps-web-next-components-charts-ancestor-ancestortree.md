---
path: /Users/vova/gramps-web-next/components/charts/ancestor/AncestorTree.tsx
type: component
updated: 2026-01-30
status: active
---

# AncestorTree.tsx

## Purpose

Renders an interactive ancestor (pedigree) chart using D3.js, displaying a person's ancestors across multiple generations with zoom/pan support, person selection popups, and export/print capabilities.

## Exports

- `AncestorTree` — Memoized React component that renders a D3-based ancestor tree chart with toolbar controls and person popup interactions.

## Dependencies

- react (useRef, useEffect, useState, memo)
- d3
- [[base-types]] `BaseChartProps`, `TreeNode`
- [[TreeSettings]] `getTreeSettings`
- [[tree-api]] `getTreePeople`
- [[tree-builder]] `buildAncestorTree`, `getPersonByGrampsId`
- [[render-person-box]] `renderPersonBox`
- [[chart-styles]] `addSvgDefs`, `CHART_STYLES`
- [[ChartToolbar]] `ChartToolbar`
- [[PersonPopup]] `PersonPopup`
- [[export-chart]] `exportChartToPng`, `printChart`

## Used By

TBD

## Notes

- Uses `memo` wrapper exported as `AncestorTree` for render optimization.
- Manages D3 zoom behavior via `zoomRef` for programmatic zoom-in, zoom-out, and fit-to-screen from the `ChartToolbar`.
- Data loading and D3 rendering are split into separate `useEffect` hooks keyed on `personId`/`settings` and `treeData` respectively.