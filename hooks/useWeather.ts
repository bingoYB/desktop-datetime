import { useEffect } from "react"
import { useDocumentVisibility, useLocalStorageState, useRequest } from "ahooks"
import { getLocation } from "@/lib/utils"
import type { WeatherReport } from "@/service"
import { readCity, reverseCity, type City } from "@/service/cities"
import { CURRENT_INTERVAL, readWeather, refreshWeather, weatherRefreshDelay, type CachedWeather } from "@/service/weatherCache"

export interface WeatherData extends WeatherReport {
  cityName: string
  updatedAt?: number
}

export type WeatherStatus = "locating" | "no-location" | "loading" | "ready" | "error"

function dayAt(now: Date, timezone?: string) {
  if (timezone) {
    try {
      return now.toLocaleDateString("sv-SE", { timeZone: timezone })
    } catch {
      // Older devices may not know a recently added time zone.
    }
  }
  return now.toLocaleDateString("sv-SE")
}

export function useWeather(now: Date) {
  const [city, setCity] = useLocalStorageState<City | null>("desktop-city-v1", {
    defaultValue: null,
    deserializer: readCity,
  })
  const location = useRequest(getLocation, { ready: !city })
  const coordinates = city ?? (location.loading ? null : location.data ?? null)
  const point = coordinates ? `${coordinates.latitude.toFixed(2)},${coordinates.longitude.toFixed(2)}` : ""
  const visible = useDocumentVisibility() === "visible"

  // A slow or unavailable reverse geocoder must never hold up the forecast.
  const [address, saveAddress] = useLocalStorageState<{ point: string; name: string }>("desktop-area-v1")
  const areaName = address?.point === point && typeof address.name === "string" ? address.name : ""
  useRequest(async () => ({
    point,
    name: coordinates ? await reverseCity(coordinates) : "",
  }), {
    ready: visible && !city && !!coordinates && !areaName,
    refreshDeps: [point],
    onSuccess: (result) => { if (result.name) saveAddress(result) },
    onError: () => { /* The UI falls back to “当前位置”. */ },
  })

  // A new location or local calendar day always needs a full report.
  const key = `${point}/${dayAt(now, city?.timezone)}`
  const [cache, saveWeather] = useLocalStorageState<CachedWeather | null>("desktop-weather-v1", {
    defaultValue: null,
    deserializer: readWeather,
  })
  const cached = cache?.key === key ? cache : null
  const { run, cancel, loading, error, params, refresh } = useRequest(refreshWeather, {
    manual: true, retryCount: 2, retryInterval: 60_000, onSuccess: saveWeather,
    onError: () => { /* Shown in WeatherPanel. */ },
  })

  useEffect(() => {
    if (!visible || !coordinates) return
    const controller = new AbortController()
    const update = () => {
      if (document.visibilityState === "hidden") return
      run(coordinates, key, cached, controller.signal)
      // Success replaces this timer. After failed retries keep polling normally.
      timer = setTimeout(update, CURRENT_INTERVAL)
    }
    let timer = setTimeout(update, weatherRefreshDelay(cached, Date.now()))
    return () => {
      clearTimeout(timer)
      controller.abort()
      cancel()
    }
  }, [visible, coordinates, key, cached, run, cancel])

  const selectCity = (selected: City | null) => {
    if (selected) {
      location.cancel()
      location.mutate(null)
    } else if (!city) {
      location.refresh()
    }
    setCity(selected)
  }

  const cityName = city?.name || areaName
  const failed = !!error && params?.[1] === key && params[2] === cached
  const status: WeatherStatus = !coordinates
    ? location.loading ? "locating" : "no-location"
    : cached ? "ready" : !loading && failed ? "error" : "loading"

  return {
    weather: cached ? { ...cached.report, cityName, updatedAt: cached.time } : null,
    status,
    coordinates,
    retry: coordinates ? refresh : location.refresh,
    city,
    cityName,
    selectCity,
    stale: !!cached && failed,
  }
}
