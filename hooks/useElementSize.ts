import { useCallback, useState } from "react"

export interface ElementSize {
  width: number
  height: number
}

/** Tracks the inner size of an element without padding. Returns a callback ref and the size. */
export function useElementSize<T extends HTMLElement>(): [(node: T | null) => void, ElementSize] {
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 })

  const ref = useCallback((node: T | null) => {
    if (!node) return

    const measure = () => {
      const { clientWidth: width, clientHeight: height } = node
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height }
      )
    }
    // Measure right away so the first paint already has the final layout.
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [ref, size]
}
