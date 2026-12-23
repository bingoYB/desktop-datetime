"use client"

import { useMemo, useState } from "react"
import { Dashboard } from "@/components/Dashboard"
import type { WeatherData } from "@/hooks/useWeather"
import { WEATHER_SCENES, type WeatherScene } from "@/lib/weather-scene"
import type { WeatherForecastDay, WeatherNow } from "@/service"

const SCENES: Record<WeatherScene, { icon: string; text: string; temp: string }> = {
  sunny: { icon: "100", text: "晴", temp: "28" },
  clearNight: { icon: "150", text: "晴", temp: "16" },
  partlyCloudy: { icon: "101", text: "多云", temp: "22" },
  cloudy: { icon: "104", text: "阴", temp: "14" },
  rain: { icon: "305", text: "小雨", temp: "10" },
  snow: { icon: "400", text: "小雪", temp: "-3" },
  thunder: { icon: "302", text: "雷阵雨", temp: "25" },
  fog: { icon: "501", text: "雾", temp: "9" },
  wind: { icon: "503", text: "扬沙", temp: "12" },
}
const FORECAST: Array<[low: number, high: number, icon: string, text: string]> = [
  [7, 10, "305", "小雨"],
  [8, 9, "104", "阴"],
  [5, 10, "100", "晴"],
  [-1, 7, "101", "多云"],
  [-4, 2, "400", "小雪"],
  [0, 8, "503", "扬沙"],
  [4, 13, "100", "晴"],
]
const SHANGHAI = { latitude: 31.23, longitude: 121.47 }

function getMockWeather(scene: WeatherScene, today: Date): WeatherData {
  const { icon, text, temp } = SCENES[scene]
  return {
    cityName: "上海市 浦东新区",
    today: {
      temp,
      icon,
      text,
      feelsLike: String(Number(temp) - 2),
      humidity: "86",
      windDir: "东北风",
      windScale: "3",
      precip: "0.4",
      cloud: "72",
      pressure: "1026",
    } as WeatherNow,
    forecast: FORECAST.map(([low, high, iconDay, textDay], index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index)
      const fxDate = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part) => String(part).padStart(2, "0"))
        .join("-")
      return { fxDate, tempMin: String(low), tempMax: String(high), iconDay, textDay } as WeatherForecastDay
    }),
  }
}

/**
 * Development aid: the real dashboard with made-up weather at any time of day.
 * Accepts ?scene=, ?minute=, ?date= and ?bare (hides the controls).
 */
export function WeatherPreview() {
  const [query] = useState(() => new URLSearchParams(window.location.search))
  const [scene, setScene] = useState<WeatherScene>(() => {
    const requested = query.get("scene") as WeatherScene
    return WEATHER_SCENES.includes(requested) ? requested : "sunny"
  })
  const [minute, setMinute] = useState(() => Number(query.get("minute") ?? 624))
  const [today] = useState(() => new Date(query.get("date") ?? Date.now()))

  const now = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, minute),
    [minute, today]
  )
  const weather = useMemo(() => getMockWeather(scene, today), [scene, today])

  return (
    <main>
      <Dashboard
        now={now}
        weather={weather}
        weatherStatus="ready"
        coordinates={SHANGHAI}
        onRetryWeather={() => undefined}
      />
      {!query.has("bare") && (
        <form className="fixed left-1/2 top-2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg bg-black/80 px-3 py-2 text-sm text-white">
          <select
            aria-label="Weather scene"
            className="bg-transparent"
            value={scene}
            onChange={(event) => setScene(event.target.value as WeatherScene)}
          >
            {WEATHER_SCENES.map((name) => (
              <option key={name} value={name} className="text-black">
                {name}
              </option>
            ))}
          </select>
          <input
            aria-label="Time of day"
            type="range"
            min={0}
            max={1439}
            value={minute}
            onChange={(event) => setMinute(Number(event.target.value))}
          />
        </form>
      )}
    </main>
  )
}
