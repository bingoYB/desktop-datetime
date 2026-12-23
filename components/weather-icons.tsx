import type { ReactElement } from "react"
import { cn } from "@/lib/utils"

export type LocalWeatherIconName =
  | "sunny"
  | "clearNight"
  | "partlyCloudyDay"
  | "partlyCloudyNight"
  | "cloudy"
  | "rain"
  | "drizzle"
  | "thunder"
  | "hail"
  | "snow"
  | "fog"
  | "wind"
  | "tornado"

/**
 * Drawn with the same flat-ended, even stroke as the numerals. The cloud uses
 * the text colour; whatever the sky is doing uses the accent colour.
 */
const ACCENT = "var(--accent)"
const CLOUD = "M13.5 34h22a8 8 0 0 0 1.4-15.9A12 12 0 0 0 14 19.3 7.4 7.4 0 0 0 13.5 34Z"
const LOW_CLOUD = "M13.5 41h22a8 8 0 0 0 1.4-15.9A12 12 0 0 0 14 26.3 7.4 7.4 0 0 0 13.5 41Z"

function Cloud({ low = false }: { low?: boolean }) {
  return <path d={low ? LOW_CLOUD : CLOUD} fill="var(--ground)" />
}

const ICONS: Record<LocalWeatherIconName, ReactElement> = {
  sunny: (
    <g stroke={ACCENT}>
      <circle cx="24" cy="24" r="8.5" fill={ACCENT} stroke="none" />
      <path d="M24 4.5v6.5M24 37v6.5M4.5 24H11M37 24h6.5M10.2 10.2l4.6 4.6M33.2 33.2l4.6 4.6M10.2 37.8l4.6-4.6M33.2 14.8l4.6-4.6" />
    </g>
  ),
  clearNight: (
    <path d="M38.5 29.2A16 16 0 0 1 18.8 9.5a16 16 0 1 0 19.7 19.7Z" fill={ACCENT} stroke="none" />
  ),
  partlyCloudyDay: (
    <>
      <g stroke={ACCENT}>
        <circle cx="33" cy="16" r="7.5" fill={ACCENT} stroke="none" />
        <path d="M33 1.5V6M43.2 5.8l-3.1 3.1M47.5 16H43" />
      </g>
      <Cloud low />
    </>
  ),
  partlyCloudyNight: (
    <>
      <path d="M44.5 18.6A11.5 11.5 0 0 1 30.4 4.5a11.5 11.5 0 1 0 14.1 14.1Z" fill={ACCENT} stroke="none" />
      <Cloud low />
    </>
  ),
  cloudy: (
    <>
      <path d="M25 9.6A9.5 9.5 0 0 1 41 16a7 7 0 0 1 3.5 9" stroke={ACCENT} />
      <Cloud low />
    </>
  ),
  rain: (
    <>
      <Cloud />
      <path d="M17 38.5 14 46M26 38.5 23 46M35 38.5 32 46" stroke={ACCENT} />
    </>
  ),
  drizzle: (
    <>
      <Cloud />
      <path d="M18 38.5 16.6 42M31 38.5 29.6 42M24 43 22.6 46.5" stroke={ACCENT} />
    </>
  ),
  thunder: (
    <>
      <Cloud />
      <path d="M27.5 28 19 39h6l-3.5 8.5L32 35.5h-6.2L30 28Z" fill={ACCENT} stroke="var(--ground)" strokeWidth="1.6" />
    </>
  ),
  hail: (
    <>
      <Cloud />
      <path d="M14 39h4v4h-4zM23 42h4v4h-4zM32 39h4v4h-4z" fill={ACCENT} stroke="none" />
    </>
  ),
  snow: (
    <>
      <Cloud />
      <g stroke={ACCENT} strokeWidth="2.2">
        <path d="M16 38v7M13 39.8l6 3.4M19 39.8l-6 3.4M32 38v7M29 39.8l6 3.4M35 39.8l-6 3.4" />
      </g>
    </>
  ),
  fog: (
    <>
      <path d="M8.6 27A7.4 7.4 0 0 1 14 16.3a12 12 0 0 1 22.9-1.2A8 8 0 0 1 41.5 27" />
      <path d="M6 33h36M12 40h24" stroke={ACCENT} />
    </>
  ),
  wind: (
    <>
      <path d="M5 19h22a5.5 5.5 0 1 0-5.3-7" />
      <path d="M5 27h32a5.5 5.5 0 1 1-5.3 7" stroke={ACCENT} />
      <path d="M5 35h17" />
    </>
  ),
  tornado: (
    <>
      <path d="M7 9h34M12 17h26" />
      <path d="M17 25h18M20 33h11M23 41h5" stroke={ACCENT} />
    </>
  ),
}

export function GeneratedWeatherIcon({
  name,
  className,
}: {
  name: LocalWeatherIconName
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinejoin="round"
      className={cn("h-full w-full", className)}
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
