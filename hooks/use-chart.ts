import { useEffect, useRef, useState } from 'react'
import type { ChartDimensions } from '@/lib/charts/types'

/**
 * Hook for managing D3 chart lifecycle
 */
export function useChart<T extends HTMLElement = HTMLDivElement>(
  renderFn: (element: T, dimensions: ChartDimensions) => () => void,
  dependencies: unknown[] = []
) {
  const ref = useRef<T>(null)
  const [dimensions, setDimensions] = useState<ChartDimensions>({
    width: 800,
    height: 600,
    margin: { top: 40, right: 40, bottom: 40, left: 40 },
  })

  // Handle resize
  useEffect(() => {
    const updateDimensions = () => {
      if (ref.current) {
        const { width, height } = ref.current.getBoundingClientRect()
        setDimensions((prev) => ({
          ...prev,
          width: width || 800,
          height: height || 600,
        }))
      }
    }

    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])

  // Render chart
  useEffect(() => {
    if (!ref.current) return

    const cleanup = renderFn(ref.current, dimensions)
    return cleanup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dimensions, ...dependencies])

  return ref
}

/**
 * Hook for getting responsive chart dimensions
 */
export function useChartDimensions(containerRef: React.RefObject<HTMLElement>) {
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect()
        setDimensions({
          width: width || 800,
          height: height || 600,
        })
      }
    }

    updateDimensions()
    const resizeObserver = new ResizeObserver(updateDimensions)

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    return () => resizeObserver.disconnect()
  }, [containerRef])

  return dimensions
}
