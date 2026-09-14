import { useSyncExternalStore } from "react"

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  document.addEventListener("visibilitychange", onChange)
  media.addEventListener("change", onChange)
  return () => {
    document.removeEventListener("visibilitychange", onChange)
    media.removeEventListener("change", onChange)
  }
}

export function useAnimationAllowed() {
  return useSyncExternalStore(subscribe, () =>
    document.visibilityState === "visible" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  () => false)
}
