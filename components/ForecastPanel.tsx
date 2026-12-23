import WeatherIcon from "@/components/WeatherIcon"
import type { WeatherForecastDay } from "@/service"

const WEEK_DAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"]
const MAX_DAYS = 7

function getDayName(date: string, index: number): string {
  if (index === 0) return "今天"
  const [year, month, day] = date.split("-").map(Number)
  return WEEK_DAYS[new Date(year, month - 1, day).getDay()] ?? date
}

/** Seven days on one shared temperature scale, so the week reads as a shape. */
export function ForecastPanel({ forecast }: { forecast: WeatherForecastDay[] }) {
  const days = forecast.slice(0, MAX_DAYS)
  const lowest = Math.min(...days.map((day) => Number(day.tempMin)))
  const highest = Math.max(...days.map((day) => Number(day.tempMax)))
  const span = Math.max(highest - lowest, 1)

  return (
    <section className="panel forecast" aria-label="未来七天预报">
      <ol style={{ gridTemplateColumns: `repeat(${Math.max(days.length, 1)}, minmax(0, 1fr))` }}>
        {days.map((day, index) => {
          const top = ((highest - Number(day.tempMax)) / span) * 100
          const bottom = ((Number(day.tempMin) - lowest) / span) * 100
          return (
            <li key={day.fxDate} data-today={index === 0}>
              <span className="forecast-day">{getDayName(day.fxDate, index)}</span>
              <WeatherIcon icon={day.iconDay} label={day.textDay} className="forecast-icon" />
              <div className="forecast-track">
                {/* Leave room for a visible bar even when high and low are equal. */}
                <div className="forecast-bar" style={{ top: `${Math.min(top, 88)}%`, bottom: `${Math.min(bottom, 88 - Math.min(top, 88))}%` }}>
                  <span className="forecast-high">{day.tempMax}°</span>
                  <span className="forecast-low">{day.tempMin}°</span>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
