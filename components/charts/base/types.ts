import type { RelativeKind } from '@/lib/tree/add-relative'

export interface PersonNode {
  handle: string
  gramps_id: string
  profile?: {
    name_given?: string
    name_surname?: string
    birth?: {
      date?: string
      year?: number
    }
    death?: {
      date?: string
      year?: number
    }
  }
  primary_name?: {
    first_name?: string
    surname_list?: Array<{
      surname: string
    }>
  }
  gender?: number // 0 = female, 1 = male
  media_list?: Array<{
    // A MediaRef names its Media row `ref`, not `handle` — the old spelling
    // here made every portrait URL read `.../media/undefined/...`.
    ref: string
    rect?: number[] // crop, in percent of the image; `[]` when uncropped
  }>
  extended?: {
    primary_parent_family?: {
      father?: string
      mother?: string
    }
    families?: Array<{
      handle: string
      father?: string
      mother?: string
      children?: string[]
      relationship_type?: string
    }>
    event_ref_list?: Array<{
      role: string
      handle: string
    }>
  }
}

export interface TreeNode {
  data: PersonNode
  handle: string
  gramps_id: string
  name: string
  birth?: string
  death?: string
  gender?: number
  imageUrl?: string
  children?: TreeNode[]
  x?: number
  y?: number
  depth?: number
  parent?: TreeNode
  // For D3 hierarchy
  _children?: TreeNode[]
}

export interface ChartDimensions {
  boxWidth: number
  boxHeight: number
  gapX: number
  gapY: number
  padding: number
  imageRadius: number
  imagePadding: number
}

export interface TreeSettings {
  // Number of generations shown ABOVE and BELOW the focus person (1–5). The
  // family view computes a precise kinship membership from this bound rather
  // than rendering everyone within a raw degree of separation.
  maxDegreeOfSeparation: number
  // Generations the ancestors pedigree reaches back beyond the root (2–5).
  ancestorGenerations: number
  // Generations the descendants pedigree follows down from the root (2–5).
  descendantGenerations: number
  // Whether the descendants pedigree follows daughters' children (cháu ngoại).
  // Off = sons' lines only, the traditional gia phả convention.
  includeMaternalDescendants: boolean
  // Flow of the ancestors/descendants pedigrees: left-to-right or
  // top-to-bottom (ancestors stack above the root, descendants below).
  pedigreeOrientation: 'horizontal' | 'vertical'
  // Ancestor generations (rings) the fan chart renders beyond the root (2–5).
  fanGenerations: number
  nameDisplayFormat: 'surname-first' | 'given-first'
}

export interface BaseChartProps {
  personId: string
  onPersonSelect: (personId: string) => void
  // Re-root the chart on a person (explore their relatives as the new focus).
  onSetRoot?: (personId: string) => void
  settings?: Partial<TreeSettings>
  /** Keepers and editors get the add affordances; everyone else never sees them. */
  canEdit?: boolean
  /**
   * Open the add-relative form for `anchor`. `nameOf` resolves any handle the
   * chart has loaded to a display name — the form needs it to say "with Thanh
   * Trinh" rather than "Family 2".
   */
  onAddRelative?: (
    anchor: PersonNode,
    kind: RelativeKind,
    nameOf: (handle: string) => string
  ) => void
}

export type TreeDirection = 'LTR' | 'RTL' | 'vertical' | 'radial'

export interface TreeLayout {
  root: TreeNode
  nodes: TreeNode[]
  links: Array<{
    source: TreeNode
    target: TreeNode
  }>
}

// Color constants
export const GENDER_COLORS = {
  male: '#6B7FD7', // Blue
  female: '#FFB6C1', // Pink
  unknown: '#999999',
}

// Default chart dimensions
export const DEFAULT_DIMENSIONS: ChartDimensions = {
  boxWidth: 190,
  boxHeight: 90,
  gapX: 30,
  gapY: 5,
  padding: 20,
  imageRadius: 35,
  imagePadding: 10,
}

// Special dimensions for descendant tree
export const DESCENDANT_DIMENSIONS: ChartDimensions = {
  ...DEFAULT_DIMENSIONS,
  gapX: 60, // Wider gap for descendant tree
}