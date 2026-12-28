"use client"

import { Dashboard } from "@/components/Dashboard"
import { useClock } from "@/hooks/useClock"
import { useWeather } from "@/hooks/useWeather"

export function DesktopCalendarClock() {
  const clock = useClock("minute")
  const { weather, status, coordinates, retry, city, cityName, selectCity, stale } = useWeather(clock.now)

  return (
    <Dashboard
      now={clock.now}
      weather={weather}
      weatherStatus={status}
      coordinates={coordinates}
      onRetryWeather={retry}
      location={{ city, cityName, onSelect: selectCity }}
      stale={stale}
    />
  )
}
