"use client"

import { Dashboard } from "@/components/Dashboard"
import { useClock } from "@/hooks/useClock"
import { useWeather } from "@/hooks/useWeather"

export function DesktopCalendarClock() {
  const clock = useClock("minute")
  const { weather, status, coordinates, retry } = useWeather([clock.year, clock.month, clock.date])

  return (
    <Dashboard
      now={clock.now}
      weather={weather}
      weatherStatus={status}
      coordinates={coordinates}
      onRetryWeather={retry}
    />
  )
}
