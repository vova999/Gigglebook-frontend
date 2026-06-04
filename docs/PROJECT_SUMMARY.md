# Gramps Web Next - Project Summary

A Next.js frontend for [Gramps Web](https://gramps-project.org/), providing interactive family tree visualizations powered by D3.js and Graphviz.

## Architecture

```
app/(main)/tree/page.tsx          → Tree page with view switching and navigation
components/charts/
  ancestor/AncestorTree.tsx       → Ancestor tree (left-to-right hierarchy)
  descendant/DescendantTree.tsx   → Descendant tree (right-to-left hierarchy)
  relationship/RelationshipGraph.tsx → Relationship graph (Graphviz + D3)
  base/types.ts                   → Shared types (PersonNode, TreeNode, etc.)
  utils/tree-builder.ts           → Recursive tree construction utilities
lib/api/
  client.ts                       → API client (fetch wrapper with auth)
  tree.ts                         → Tree data fetching and normalization
lib/auth/tokens.ts                → Auth tokens and home person storage
app/(main)/tree/components/
  TreeSettings.tsx                → Settings dialog (localStorage-backed)
  TreeControls.tsx                → Navigation controls (back/forward/home)
```

## Tree Views

### Ancestor Tree
Renders ancestors of a person as a left-to-right D3 tree hierarchy. Uses `IsLessThanNthGenerationAncestorOf` filter to fetch data. Recursive tree builder traverses `primary_parent_family` upward.

### Descendant Tree
Renders descendants right-to-left. Uses `IsLessThanNthGenerationDescendantOf` filter. Traverses `extended.families[].children` downward.

### Relationship Graph
The most complex view. Renders all people within N degrees of separation using a hybrid Graphviz (layout) + D3 (rendering) approach.

**Layout pipeline:**
1. Fetch people via `DegreesOfSeparation` filter + batch-fetch all families
2. Build DOT graph with person nodes, marriage nodes (red circles), and edges
3. Separate paternal (left) and maternal (right) sides using subgraphs with `rank=same`
4. Compute layout with `@hpcc-js/wasm` Graphviz (dot engine)
5. Parse SVG output to extract node positions
6. Render with D3: person boxes, marriage nodes, spouse edges, orthogonal child connectors

**Key features:**
- Father's family on the left, mother's family on the right (including grandparents)
- Males positioned left, females right within each group
- Marriage nodes (red circles) connect spouses
- Children centered below parent marriage nodes via orthogonal connectors (vertical + horizontal bar + vertical drops)
- Multiple spouse support: first spouse adjacent, subsequent spouses further out
- Children of subsequent marriages positioned below that spouse (not the marriage node)
- Childless couples still connected via marriage edges
- Parents of the home person highlighted with amber/gold styling

## API Integration

All data comes from the Gramps Web REST API:

- **`/api/people/?rules=<filter>&extend=...`** — Filtered person queries with extended family data
- **`/api/families/?rules=<filter>`** — Family detail queries (batch fetch by handle)
- **`/api/settings/`** — Home person and app settings

Filter rules are JSON-encoded and support `or`/`and` combinations of named rules like `IsLessThanNthGenerationAncestorOf`, `DegreesOfSeparation`, `HasHandle`.

Data normalization handles API response variations — `extended.families` may contain full family objects (with `father_handle`, `mother_handle`, `child_ref_list`) or just handles requiring a second fetch.

## Navigation

- URL-driven: `?person=<grampsId>&view=<viewType>`
- Browser-like history (back/forward) with max 100 entries
- Home person from localStorage or API settings
- Click any person node to navigate to them

## Settings

Stored in localStorage as `treeSettings`:

| Setting | Default | Description |
|---------|---------|-------------|
| `maxAncestorGenerations` | 3 | Ancestor tree depth |
| `maxDescendantGenerations` | 1 | Descendant tree depth |
| `maxDegreeOfSeparation` | 2 | Relationship graph radius |
| `nameDisplayFormat` | `surname-first` | Name display order |

## Tech Stack

- **Framework:** Next.js (App Router)
- **Rendering:** D3.js (SVG)
- **Layout:** Graphviz via `@hpcc-js/wasm` (relationship graph only)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
