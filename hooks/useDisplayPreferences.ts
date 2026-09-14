import { useSyncExternalStore } from "react"

const defaults = { powerSaving: true, showSeconds: true }
type Preference = keyof typeof defaults
const key = "desktop-display-preferences-v1"
let preferences = defaults
let initialized = false
const listeners = new Set<() => void>()

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null")
    preferences = {
      powerSaving: typeof saved?.powerSaving === "boolean" ? saved.powerSaving : true,
      showSeconds: typeof saved?.showSeconds === "boolean" ? saved.showSeconds : true,
    }
  } catch {
    // 存储不可用时保持本次会话设置。
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return
    readPreferences()
    listeners.forEach((notify) => notify())
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function getSnapshot() {
  if (!initialized) {
    initialized = true
    readPreferences()
  }
  return preferences
}

function setPreference(name: Preference, value: boolean) {
  preferences = { ...getSnapshot(), [name]: value }
  try {
    localStorage.setItem(key, JSON.stringify(preferences))
  } catch {
    // 隐私模式等场景仍可在本次会话切换。
  }
  listeners.forEach((notify) => notify())
}

export function useDisplayPreferences() {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => defaults)
  return { ...value, setPreference }
}
