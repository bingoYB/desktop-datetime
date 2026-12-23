"use client"

import WeatherBackground, { type WeatherCondition } from "@/components/Weather/WeatherBackground"
import WeatherEffects from "@/components/Weather/WeatherEffects"
import type { SkyPalette } from "@/lib/sky"
import { resolveWeatherScene } from "@/lib/weather-scene"

function resolveCondition(icon: string): WeatherCondition {
  const code = Number.parseInt(icon, 10)
  if (code >= 302 && code <= 304) return "storm"
  if (code >= 300 && code < 400) return "rain"
  if (code === 400 || code === 408) return "gentle-snow"
  if (code >= 400 && code < 500) return "snow"
  if (code >= 500 && code <= 515) return "fog"
  return "none"
}

/** Full-screen weather behind the content, dimmed so that text stays readable. */
export default function WeatherBackdrop({ icon, palette }: { icon: string; palette: SkyPalette }) {
  const condition = resolveCondition(icon)

  return (
    <div className="backdrop" aria-hidden="true">
      {condition === "none" ? (
        <WeatherEffects scene={resolveWeatherScene(icon)} isDarkTheme={palette.isDark} />
      ) : (
        <WeatherBackground weather={condition} sky={palette.stops} />
      )}
      <div className="backdrop-veil" />
    </div>
  )
}
