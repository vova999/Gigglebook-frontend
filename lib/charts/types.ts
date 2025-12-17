/**
 * Chart-related type definitions
 */

export interface ChartNode {
  id: string
  name: string
  handle: string
  gender?: number
  birth?: string
  death?: string
  x?: number
  y?: number
  depth?: number
  children?: ChartNode[]
  parent?: ChartNode
  spouse?: ChartNode
}

export interface ChartLink {
  source: ChartNode
  target: ChartNode
  type?: 'parent' | 'spouse' | 'child'
}

export interface ChartDimensions {
  width: number
  height: number
  margin: {
    top: number
    right: number
    bottom: number
    left: number
  }
}

export interface ChartConfig {
  nodeRadius?: number
  nodeSpacing?: number
  levelHeight?: number
  colors?: {
    male?: string
    female?: string
    unknown?: string
  }
}

export interface FanChartOptions extends ChartConfig {
  generations?: number
  startAngle?: number
  endAngle?: number
}

export interface TreeChartOptions extends ChartConfig {
  direction?: 'vertical' | 'horizontal'
  maxGenerations?: number
}
