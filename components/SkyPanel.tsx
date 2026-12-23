"use client"

import { useId } from "react"
import { useElementSize } from "@/hooks/useElementSize"
import type { SkyState } from "@/hooks/useSky"
import { formatMinutes, type MoonState } from "@/lib/sky"

/** Share of the plot above the horizon. The night only needs to be hinted at. */
const DAY_SHARE = 0.66
const PADDING_TOP = 16
const PADDING_BOTTOM = 26
const HOUR_LABELS = [0, 6, 12, 18, 24]

function formatDuration(minutes: number): string {
  const total = Math.round(minutes)
  return `${Math.floor(total / 60)} 小时 ${total % 60} 分`
}

/** The lit part is half a disc plus or minus an ellipse, as seen from the north. */
function Moon({ moon }: { moon: MoonState }) {
  const id = useId()
  const isWaxing = moon.phase < 0.5
  const terminator = Math.cos(moon.phase * 2 * Math.PI) * 46
  const bulgesRight = isWaxing ? terminator > 0 : terminator < 0
  const lit = [
    "M50 4",
    `A46 46 0 0 ${isWaxing ? 1 : 0} 50 96`,
    `A${Math.abs(terminator).toFixed(2)} 46 0 0 ${bulgesRight ? 0 : 1} 50 4Z`,
  ].join("")

  return (
    <svg viewBox="0 0 100 100" className="sky-moon" aria-hidden="true" focusable="false">
      <circle cx="50" cy="50" r="46" fill="var(--line)" />
      <clipPath id={id}>
        <path d={lit} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx="50" cy="50" r="46" fill="var(--moon)" />
        <g fill="var(--ground)" opacity="0.13">
          <ellipse cx="35" cy="31" rx="15" ry="12" />
          <ellipse cx="60" cy="33" rx="10" ry="8" />
          <ellipse cx="70" cy="46" rx="9" ry="7" />
          <ellipse cx="24" cy="51" rx="11" ry="15" />
          <ellipse cx="42" cy="64" rx="10" ry="7" />
          <circle cx="56" cy="83" r="3.6" />
        </g>
      </g>
    </svg>
  )
}

function SunPath({ sky, width, height }: { sky: SkyState; width: number; height: number }) {
  const id = useId()
  const { solar, altitude, minuteOfDay, palette } = sky
  const plotHeight = height - PADDING_TOP - PADDING_BOTTOM
  const dayHeight = plotHeight * DAY_SHARE
  const nightHeight = plotHeight - dayHeight
  const pixelsPerDegree = dayHeight / Math.max(solar.maxAltitude, 8)
  const horizon = PADDING_TOP + dayHeight
  const discRadius = Math.min(16, Math.max(7, height * 0.024))

  const x = (minute: number) => (minute / 1440) * width
  // True to scale by day; below the horizon it eases off without a kink.
  const y = (degrees: number) =>
    degrees >= 0
      ? horizon - degrees * pixelsPerDegree
      : horizon + nightHeight * (1 - Math.exp((degrees * pixelsPerDegree) / nightHeight))
  const points = solar.curve.map((degrees, index) =>
    `${x((index / (solar.curve.length - 1)) * 1440).toFixed(1)} ${y(degrees).toFixed(1)}`
  )
  const line = `M${points.join("L")}`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sky-chart" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-day`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={PADDING_TOP} y2={horizon}>
          {palette.stops.map((color, index) => (
            <stop key={index} offset={[0, 0.36, 0.72, 1][index]} stopColor={color} />
          ))}
        </linearGradient>
        <clipPath id={`${id}-above`}>
          <rect x="0" y="0" width={width} height={horizon} />
        </clipPath>
      </defs>

      <path d={`${line}L${width} ${height}L0 ${height}Z`} fill={`url(#${id}-day)`} clipPath={`url(#${id}-above)`} />
      <path d={line} fill="none" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" />
      <path d={`M0 ${horizon}H${width}`} stroke="var(--ink-faint)" strokeWidth="1" />

      {solar.sunrise !== null && (
        <text x={x(solar.sunrise)} y={horizon} dx="0.9em" dy="1.12em" className="sky-time">
          {formatMinutes(solar.sunrise)}
        </text>
      )}
      {solar.sunset !== null && (
        <text x={x(solar.sunset)} y={horizon} dx="-0.9em" dy="1.12em" textAnchor="end" className="sky-time">
          {formatMinutes(solar.sunset)}
        </text>
      )}

      {HOUR_LABELS.map((hour) => (
        <text
          key={hour}
          x={x(hour * 60)}
          y={height - 4}
          textAnchor={hour === 0 ? "start" : hour === 24 ? "end" : "middle"}
          className="sky-hour"
        >
          {hour}
        </text>
      ))}

      <circle cx={x(minuteOfDay)} cy={y(altitude)} r={discRadius * 1.55} fill="var(--ground)" />
      <circle cx={x(minuteOfDay)} cy={y(altitude)} r={discRadius} fill={altitude > -0.8 ? palette.disc : "var(--ink-soft)"} />
    </svg>
  )
}

interface SkyPanelProps {
  sky: SkyState
  isEstimated: boolean
}

export function SkyPanel({ sky, isEstimated }: SkyPanelProps) {
  const [chartRef, chart] = useElementSize<HTMLDivElement>()
  const { solar, moon } = sky
  const daylight = solar.sunrise !== null && solar.sunset !== null ? solar.sunset - solar.sunrise : null

  return (
    <section className="panel sky" aria-label="日月">
      <div ref={chartRef} className="sky-plot">
        {chart.width > 0 && chart.height > 60 && <SunPath sky={sky} width={chart.width} height={chart.height} />}
      </div>
      <div className="sky-facts">
        <Moon moon={moon} />
        <dl>
          <div>
            <dt>月相</dt>
            <dd>{moon.name}</dd>
          </div>
          <div>
            <dt>月面照亮</dt>
            <dd>{Math.round(moon.illumination * 100)}%</dd>
          </div>
          {daylight !== null && (
            <div>
              <dt>昼长{isEstimated && "（按时区估算）"}</dt>
              <dd>{formatDuration(daylight)}</dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  )
}
