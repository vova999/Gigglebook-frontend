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
    handle: string
    rect?: [number, number, number, number] // crop rectangle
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
  maxDegreeOfSeparation: number
  // When false (default) the family view shows only the blood pedigree (plus
  // spouses married directly to a placed person). When true it also shows the
  // detached in-law fragments the degree-of-separation query returns.
  showInLaws: boolean
  maxImagesDisplayed: number
  nameDisplayFormat: 'surname-first' | 'given-first'
  fanChartColorScheme: 'events' | 'notes' | 'birth' | 'death' | 'age' | 'surname' | 'religion' | 'frequency'
}

export interface BaseChartProps {
  personId: string
  onPersonSelect: (personId: string) => void
  settings?: Partial<TreeSettings>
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