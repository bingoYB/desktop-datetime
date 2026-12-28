import { ChevronDown } from "lucide-react"
import { NumeralText } from "@/components/Numerals"
import WeatherIcon from "@/components/WeatherIcon"
import type { WeatherData, WeatherStatus } from "@/hooks/useWeather"

const STATUS_TEXT: Record<Exclude<WeatherStatus, "ready">, { title: string; hint: string }> = {
  locating: { title: "正在定位", hint: "获取位置后会显示当地天气" },
  loading: { title: "正在获取天气", hint: "稍等片刻" },
  "no-location": { title: "选择城市查看天气", hint: "手动选择城市，或允许浏览器定位" },
  error: { title: "天气暂时取不到", hint: "请检查网络后重试" },
}

interface WeatherPanelProps {
  weather: WeatherData | null
  status: WeatherStatus
  onRetry: () => void
  onChooseCity?: () => void
  cityName?: string
  stale?: boolean
}

export function WeatherPanel({ weather, status, onRetry, onChooseCity, cityName, stale }: WeatherPanelProps) {
  const today = weather?.today

  if (!today) {
    const { title, hint } = STATUS_TEXT[status === "ready" ? "error" : status]
    const canRetry = status === "no-location" || status === "error"
    return (
      <section className="panel weather weather-empty" aria-label="天气" aria-live="polite">
        <p className="weather-condition">{title}</p>
        <p className="weather-hint">{cityName && `${cityName} · `}{hint}</p>
        <div className="weather-actions">
          {onChooseCity && (
            <button type="button" className="text-button" onClick={onChooseCity} aria-haspopup="dialog">
              选择城市
            </button>
          )}
          {canRetry && (
            <button type="button" className="text-button" onClick={onRetry}>
              {status === "error" ? "重新获取" : "重新定位"}
            </button>
          )}
        </div>
      </section>
    )
  }

  const range = weather.forecast[0]
  const updated = weather.updatedAt ? new Date(weather.updatedAt) : null
  const facts: Array<[label: string, value: string | undefined, unit: string]> = [
    ["体感", today.feelsLike, "°"],
    ["湿度", today.humidity, "%"],
    [today.windDir || "风力", today.windScale, "级"],
    ["降水", today.precip, " mm"],
    ["云量", today.cloud, "%"],
    ["气压", today.pressure, " hPa"],
  ]

  return (
    <section className="panel weather" aria-label="天气">
      <div className="weather-now" data-long-temp={today.temp.length > 2}>
        <NumeralText text={`${today.temp}°`} className="weather-temp" />
        <span className="sr-only">{today.temp}度</span>
        <WeatherIcon icon={today.icon} className="weather-icon" />
        <div className="weather-summary">
          <p className="weather-condition">
            {today.text}
            {range && (
              <span>
                {range.tempMin}° – {range.tempMax}°
              </span>
            )}
          </p>
          <div className="weather-location">
            {onChooseCity ? (
              <button
                type="button"
                className="weather-city"
                onClick={onChooseCity}
                aria-label={`选择城市，当前为${weather.cityName || "当前位置"}`}
                aria-haspopup="dialog"
              >
                <span className="weather-place">{weather.cityName || "当前位置"}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            ) : <p className="weather-place">{weather.cityName}</p>}
            {updated && (
              <time className="weather-updated" dateTime={updated.toISOString()} title="上次获取天气的时间（设备时间）">
                {updated.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} 更新
              </time>
            )}
            {stale && <button type="button" className="weather-stale" onClick={onRetry}>缓存天气 · 重试</button>}
          </div>
        </div>
      </div>
      <dl className="weather-facts">
        {facts.map(([label, value, unit]) => value !== undefined && (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}{unit}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
