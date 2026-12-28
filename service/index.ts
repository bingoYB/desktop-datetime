import type { Coordinates } from "@/lib/sky"
import { requestJson } from "./request.ts"

export interface WeatherNow {
  temp: string
  feelsLike?: string
  icon: string
  text: string
  windDir: string
  windScale?: string
  humidity?: string
  precip?: string
  pressure?: string
  cloud?: string
}

export interface WeatherForecastDay {
  fxDate: string
  tempMax: string
  tempMin: string
  iconDay: string
  textDay: string
}

export interface WeatherReport {
  today: WeatherNow
  forecast: WeatherForecastDay[]
}

// WMO codes → the dashboard's existing day/night artwork and weather scenes.
const CONDITIONS: Record<number, [text: string, icon: string, nightIcon?: string]> = {
  0: ["晴", "100", "150"],
  1: ["晴间多云", "103", "153"],
  2: ["多云", "101", "151"],
  3: ["阴", "104"],
  45: ["雾", "501"],
  48: ["雾凇", "501"],
  51: ["毛毛雨", "309"],
  53: ["毛毛雨", "309"],
  55: ["毛毛雨", "309"],
  56: ["冻雨", "306"],
  57: ["冻雨", "307"],
  61: ["小雨", "305"],
  63: ["中雨", "306"],
  65: ["大雨", "307"],
  66: ["冻雨", "306"],
  67: ["冻雨", "307"],
  71: ["小雪", "400"],
  73: ["中雪", "401"],
  75: ["大雪", "402"],
  77: ["米雪", "400"],
  80: ["阵雨", "300"],
  81: ["阵雨", "300"],
  82: ["强阵雨", "301"],
  85: ["阵雪", "408"],
  86: ["强阵雪", "402"],
  95: ["雷雨", "302"],
  96: ["雷雨伴冰雹", "304"],
  97: ["强雷雨", "303"],
  99: ["强雷雨伴冰雹", "304"],
}

function condition(code: number, night = false) {
  const [text, icon, nightIcon] = CONDITIONS[code] ?? ["未知", "999"]
  return { text, icon: night && nightIcon ? nightIcon : icon }
}

const WIND_DIRECTIONS = ["北风", "东北风", "东风", "东南风", "南风", "西南风", "西风", "西北风"]
// Lower bounds in metres per second, starting at force 1.
const WIND_SPEEDS = [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7, 37, 41.5, 46.2, 51, 56.1]

const CURRENT = [
  "temperature_2m", "apparent_temperature", "relative_humidity_2m", "weather_code", "is_day",
  "wind_speed_10m", "wind_direction_10m", "precipitation", "cloud_cover", "surface_pressure",
] as const
const DAILY = ["temperature_2m_min", "temperature_2m_max", "weather_code"] as const

interface ForecastResponse {
  current: Record<typeof CURRENT[number], number>
  daily?: { time: string[] } & Record<typeof DAILY[number], number[]>
}

function rounded(value: number) {
  return Number.isFinite(value) ? String(Math.round(value)) : undefined
}

export function parseWeather({ current, daily }: ForecastResponse): WeatherReport {
  const temp = rounded(current?.temperature_2m)
  if (!temp) throw new Error("缺少当前气温")

  const speed = current.wind_speed_10m
  const direction = current.wind_direction_10m
  const today = {
    ...condition(current.weather_code, current.is_day === 0),
    temp,
    feelsLike: rounded(current.apparent_temperature),
    windDir: speed < 0.3 || !Number.isFinite(direction) ? "" : WIND_DIRECTIONS[Math.round(direction / 45) % 8],
    windScale: Number.isFinite(speed) ? String(WIND_SPEEDS.filter((limit) => limit <= speed).length) : undefined,
    humidity: rounded(current.relative_humidity_2m),
    precip: Number.isFinite(current.precipitation) ? String(current.precipitation) : undefined,
    pressure: rounded(current.surface_pressure),
    cloud: rounded(current.cloud_cover),
  }

  const forecast: WeatherForecastDay[] = []
  if (!daily) return { today, forecast }
  for (const [index, fxDate] of (daily.time ?? []).slice(0, 7).entries()) {
    const tempMin = rounded(daily.temperature_2m_min?.[index])
    const tempMax = rounded(daily.temperature_2m_max?.[index])
    if (!fxDate || !tempMin || !tempMax) break
    const { icon, text } = condition(daily.weather_code?.[index])
    forecast.push({ fxDate, tempMin, tempMax, iconDay: icon, textDay: text })
  }
  return { today, forecast }
}

export async function getWeather({ latitude, longitude }: Coordinates, signal?: AbortSignal, includeForecast = true) {
  const url = new URL("https://api.open-meteo.com/v1/forecast")
  url.search = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    current: CURRENT.join(","),
    ...(includeForecast ? { daily: DAILY.join(","), forecast_days: "7" } : {}),
    timezone: "auto",
    wind_speed_unit: "ms",
  }).toString()
  return parseWeather(await requestJson<ForecastResponse>(url, signal))
}
