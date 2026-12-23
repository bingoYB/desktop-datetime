import { NumeralText } from "@/components/Numerals"
import WeatherIcon from "@/components/WeatherIcon"
import type { WeatherData, WeatherStatus } from "@/hooks/useWeather"

const STATUS_TEXT: Record<Exclude<WeatherStatus, "ready">, { title: string; hint: string }> = {
  locating: { title: "正在定位", hint: "获取位置后会显示当地天气" },
  loading: { title: "正在获取天气", hint: "稍等片刻" },
  "no-location": { title: "还不知道你在哪里", hint: "在浏览器中允许定位，即可显示当地天气" },
  error: { title: "天气暂时取不到", hint: "请检查网络后重试" },
}

interface WeatherPanelProps {
  weather: WeatherData | null
  status: WeatherStatus
  onRetry: () => void
}

export function WeatherPanel({ weather, status, onRetry }: WeatherPanelProps) {
  const today = weather?.today

  if (!today) {
    const { title, hint } = STATUS_TEXT[status === "ready" ? "error" : status]
    const canRetry = status === "no-location" || status === "error"
    return (
      <section className="panel weather weather-empty" aria-label="天气" aria-live="polite">
        <p className="weather-condition">{title}</p>
        <p className="weather-hint">{hint}</p>
        {canRetry && (
          <button type="button" className="text-button" onClick={onRetry}>
            {status === "error" ? "重新获取" : "重新定位"}
          </button>
        )}
      </section>
    )
  }

  const range = weather.forecast[0]
  const facts: Array<[label: string, value: string]> = [
    ["体感", `${today.feelsLike}°`],
    ["湿度", `${today.humidity}%`],
    [today.windDir || "风力", `${today.windScale}级`],
    ["降水", `${Number(today.precip) || 0} mm`],
    ["云量", `${today.cloud}%`],
    ["气压", `${today.pressure} hPa`],
  ].filter((fact): fact is [string, string] => !fact[1].startsWith("undefined"))

  return (
    <section className="panel weather" aria-label="天气">
      <div className="weather-now">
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
          <p className="weather-place">{weather.cityName || "当前位置"}</p>
        </div>
      </div>
      <dl className="weather-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
