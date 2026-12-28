import type { Coordinates } from "@/lib/sky"
import { getWeather, type WeatherReport } from "./index.ts"

export const CURRENT_INTERVAL = 15 * 60 * 1000
const FORECAST_INTERVAL = 4 * 60 * 60 * 1000

export interface CachedWeather {
  key: string
  time: number
  forecastTime: number
  report: WeatherReport
}

export function readWeather(value: string): CachedWeather | null {
  try {
    const cache = JSON.parse(value)
    const report = cache?.report
    if (typeof cache?.key !== "string" || !Number.isFinite(cache.time) || !Number.isFinite(new Date(cache.time).getTime()) ||
        typeof report?.today?.temp !== "string" ||
        !Array.isArray(report.forecast) || !report.forecast.every((day: { fxDate?: string }) => typeof day?.fxDate === "string")) {
      return null
    }
    // Older releases always fetched both parts together.
    return { ...cache, forecastTime: Number.isFinite(cache.forecastTime) ? cache.forecastTime : cache.time }
  } catch {
    return null
  }
}

export function weatherRefreshDelay(cache: CachedWeather | null, now: number) {
  if (!cache || now < cache.time || now < cache.forecastTime) return 0
  const next = Math.min(cache.time + CURRENT_INTERVAL, cache.forecastTime + FORECAST_INTERVAL)
  return Math.max(0, next - now)
}

export async function refreshWeather(
  place: Coordinates, key: string, cache: CachedWeather | null, signal: AbortSignal
): Promise<CachedWeather> {
  const age = cache ? Date.now() - cache.forecastTime : Infinity
  const reuse = cache?.key === key && cache.report.forecast.length === 7 && age >= 0 && age < FORECAST_INTERVAL
  const report = await getWeather(place, signal, !reuse)
  if (reuse) report.forecast = cache.report.forecast
  const time = Date.now()
  return { key, time, forecastTime: reuse ? cache.forecastTime : time, report }
}
