---
path: /Users/vova/gramps-web-next/components/charts/utils/tree-builder.ts
type: util
updated: 2026-01-30
status: active
---

# tree-builder.ts

## Purpose

Provides utility functions for extracting person data (name, dates, images) from PersonNode objects and building hierarchical tree structures (ancestor, descendant, hourglass) for genealogy chart rendering.

## Exports

- `getPersonByHandle` — Finds a PersonNode in an array by its handle identifier
- `getPersonByGrampsId` — Finds a PersonNode in an array by its Gramps ID
- `getPersonName` — Extracts a formatted display name from a PersonNode, supporting surname-first or given-first formats
- `getBirthDate` — Extracts birth date string from a PersonNode's profile data
- `getDeathDate` — Extracts death date string from a PersonNode's profile data
- `getPersonImageUrl` — Constructs a media URL for a person's image, with optional crop rect parameters
- `buildAncestorTree` — Recursively builds an ancestor TreeNode hierarchy (parents, grandparents) up to a max depth
- `buildDescendantTree` — Recursively builds a descendant TreeNode hierarchy (children, grandchildren) down to a max depth
- `buildHourglassTree` — Combines ancestor and descendant trees into a bidirectional hourglass tree
- `createEmptyNode` — Creates a placeholder TreeNode for missing persons in the tree

## Dependencies

- [[types]] (`../base/types` — `PersonNode`, `TreeNode`)

## Used By

TBD

## Notes

- Uses a `visited` Set to prevent infinite loops from circular family references
- Name extraction falls back through `primary_name` then `profile` fields, defaulting to `(Unknown)`
- Birth/death extraction has TODO markers for checking `event_ref_list` as an additional source