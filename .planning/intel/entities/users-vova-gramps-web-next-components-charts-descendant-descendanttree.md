---
path: /Users/vova/gramps-web-next/components/charts/descendant/DescendantTree.tsx
type: component
updated: 2026-01-30
status: active
---

# DescendantTree.tsx

## Purpose

Renders an interactive descendant tree chart using D3.js, displaying a person's descendants across configurable generations. Supports zoom/pan, person selection popups, and chart export/print functionality.

## Exports

- `DescendantTree` — Memoized React component that renders a descendant tree SVG chart with toolbar and person popup overlay.

## Dependencies

- react
- d3
- [[base-types]] `BaseChartProps`, `TreeNode`
- [[TreeSettings]] `getTreeSettings`
- [[tree-api]] `getTreePeople`
- [[tree-builder]] `buildDescendantTree`, `getPersonByGrampsId`
- [[render-person-box]] `renderPersonBox`
- [[chart-styles]] `addSvgDefs`, `CHART_STYLES`
- [[ChartToolbar]] `ChartToolbar`
- [[PersonPopup]] `PersonPopup`
- [[export-chart]] `exportChartToPng`, `printChart`

## Used By

TBD

## Notes

- Uses `memo` wrapper exported as `DescendantTree` for render optimization.
- Data loading and D3 rendering are split into separate `useEffect` hooks — one for async data fetch, one for SVG rendering.
- Supports click-to-select persons with a positioned popup overlay.