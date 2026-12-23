import { useSyncExternalStore } from "react"
import { PANEL_IDS, type Density, type PanelId } from "@/lib/dashboard-layout"

export type ThemePreference = "dark" | "light" | "auto"

export interface PanelPreference {
  id: PanelId
  enabled: boolean
}

export interface DisplayPreferences {
  powerSaving: boolean
  showSeconds: boolean
  weatherEffects: boolean
  theme: ThemePreference
  density: Density
  showClock: boolean
  /** Order and visibility of everything below the clock. */
  panels: PanelPreference[]
}

export const DEFAULT_PREFERENCES: DisplayPreferences = {
  powerSaving: true,
  showSeconds: true,
  weatherEffects: true,
  theme: "dark",
  density: "default",
  showClock: true,
  panels: PANEL_IDS.map((id) => ({ id, enabled: true })),
}

const STORAGE_KEY = "desktop-display-preferences-v1"
const THEMES: ThemePreference[] = ["dark", "light", "auto"]
const DENSITIES: Density[] = ["compact", "default", "spacious"]

let preferences = DEFAULT_PREFERENCES
let initialized = false
const listeners = new Set<() => void>()

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

function readOption<T extends string>(value: unknown, options: T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback
}

/** Keep the saved order, drop unknown panels and append ones added since. */
function readPanels(value: unknown): PanelPreference[] {
  const saved = Array.isArray(value) ? (value as Array<Partial<PanelPreference> | null>) : []
  const panels: PanelPreference[] = []

  for (const item of saved) {
    const id = item?.id
    if (!id || !PANEL_IDS.includes(id) || panels.some((panel) => panel.id === id)) continue
    panels.push({ id, enabled: readBoolean(item.enabled, true) })
  }
  for (const id of PANEL_IDS) {
    if (!panels.some((panel) => panel.id === id)) panels.push({ id, enabled: true })
  }
  return panels
}

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
    preferences = {
      powerSaving: readBoolean(saved?.powerSaving, DEFAULT_PREFERENCES.powerSaving),
      showSeconds: readBoolean(saved?.showSeconds, DEFAULT_PREFERENCES.showSeconds),
      weatherEffects: readBoolean(saved?.weatherEffects, DEFAULT_PREFERENCES.weatherEffects),
      theme: readOption(saved?.theme, THEMES, DEFAULT_PREFERENCES.theme),
      density: readOption(saved?.density, DENSITIES, DEFAULT_PREFERENCES.density),
      showClock: readBoolean(saved?.showClock, DEFAULT_PREFERENCES.showClock),
      panels: readPanels(saved?.panels),
    }
  } catch {
    // Storage unavailable or corrupt: keep whatever this session already uses.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return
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

function updatePreferences(patch: Partial<DisplayPreferences>) {
  preferences = { ...getSnapshot(), ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Private mode and similar: the change still applies to this session.
  }
  listeners.forEach((notify) => notify())
}

export function useDisplayPreferences() {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_PREFERENCES)
  return { preferences: value, updatePreferences }
}
