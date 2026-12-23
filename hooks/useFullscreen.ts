import { useCallback, useSyncExternalStore } from "react"

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange)
  return () => document.removeEventListener("fullscreenchange", onChange)
}

export function useFullscreen() {
  const isActive = useSyncExternalStore(subscribe, () => Boolean(document.fullscreenElement), () => false)
  // iPhone Safari cannot put a page in fullscreen, so the button is hidden there.
  const isSupported = useSyncExternalStore(subscribe, () => Boolean(document.fullscreenEnabled), () => false)

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch (error) {
      console.error("Failed to toggle fullscreen", error)
    }
  }, [])

  return { isActive, isSupported, toggle }
}
