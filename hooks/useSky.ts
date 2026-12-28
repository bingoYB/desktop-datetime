import { useMemo } from "react"
import {
  getFallbackCoordinates,
  getMoonState,
  getSkyPalette,
  getSolarDay,
  getSunAltitude,
  type Coordinates,
  type MoonState,
  type SkyPalette,
  type SolarDay,
} from "@/lib/sky"
import type { WeatherScene } from "@/lib/weather-scene"
import type { ThemePreference } from "@/hooks/useDisplayPreferences"

export interface SkyState {
  solar: SolarDay
  moon: MoonState
  altitude: number
  minuteOfDay: number
  palette: SkyPalette
  /** Sun or moon position within the numerals, 0–1 from top left. */
  discX: number
  discY: number
}

function getDiscPosition(minute: number, altitude: number, solar: SolarDay) {
  const sunrise = solar.sunrise ?? 360
  const sunset = solar.sunset ?? 1080

  if (altitude >= -6) {
    const progress = Math.min(1, Math.max(0, (minute - sunrise) / (sunset - sunrise)))
    const height = Math.max(0, altitude) / Math.max(solar.maxAltitude, 1)
    return { discX: 0.06 + progress * 0.88, discY: 0.92 - height * 0.72 }
  }

  // The moon takes over at night and crosses the same way.
  const nightLength = 1440 - (sunset - sunrise)
  const progress = ((minute - sunset + 1440) % 1440) / nightLength
  return { discX: 0.06 + progress * 0.88, discY: 0.86 - Math.sin(progress * Math.PI) * 0.62 }
}

function cityMinute(now: Date, timeZone?: string) {
  if (timeZone) {
    try {
      const time = now.toLocaleTimeString("en-GB", {
        timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit",
      })
      const [hours, minutes] = time.split(":").map(Number)
      if (Number.isFinite(hours + minutes)) return hours * 60 + minutes
    } catch {
      // Fall back to device time on systems with older time-zone data.
    }
  }
  return now.getHours() * 60 + now.getMinutes()
}

export function useSky(
  now: Date,
  coordinates: Coordinates | null,
  scene: WeatherScene,
  theme: ThemePreference,
  timeZone?: string
): SkyState {
  // Anchor the 24-hour chart to the selected city's wall time, even across the date line.
  const minuteOfDay = cityMinute(now, timeZone)
  const midnight = (Math.floor(now.getTime() / 60_000) - minuteOfDay) * 60_000
  const latitude = coordinates?.latitude
  const longitude = coordinates?.longitude

  const { position, solar } = useMemo(() => {
    const place =
      latitude !== undefined && longitude !== undefined
        ? { latitude, longitude }
        : getFallbackCoordinates(new Date(midnight))
    return { position: place, solar: getSolarDay(midnight, place) }
  }, [midnight, latitude, longitude])

  return useMemo(() => {
    const altitude = getSunAltitude(now.getTime(), position)
    const isDark = theme === "auto" ? altitude < -0.8 : theme === "dark"

    return {
      solar,
      moon: getMoonState(now),
      altitude,
      minuteOfDay,
      palette: getSkyPalette(altitude, minuteOfDay < solar.noon, scene, isDark),
      ...getDiscPosition(minuteOfDay, altitude, solar),
    }
  }, [now, minuteOfDay, position, scene, solar, theme])
}
