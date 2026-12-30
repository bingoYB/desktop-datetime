"use client"

import { NumeralText, SkyNumerals } from "@/components/Numerals"
import { useClock } from "@/hooks/useClock"
import { useElementSize } from "@/hooks/useElementSize"
import type { SkyState } from "@/hooks/useSky"
import { getShichen, type Almanac } from "@/lib/lunar-calendar"

const WEEK_DAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"]

/** Beyond this the digits cannot stretch any further, so the date moves beside them. */
const WIDE_ASPECT = 4.85

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

function getPeriod(hour: number): string {
  if (hour < 6) return "凌晨"
  if (hour < 12) return "上午"
  if (hour < 18) return "下午"
  return "晚上"
}

/** Isolated so that a tick re-renders these two digits and nothing else. */
function Seconds() {
  const clock = useClock("second")
  return <NumeralText text={clock.seconds} className="clock-seconds" isTabular />
}

interface ClockPanelProps {
  now: Date
  sky: SkyState
  almanac: Almanac
  showSeconds: boolean
}

export function ClockPanel({ now, sky, almanac, showSeconds }: ClockPanelProps) {
  const [panelRef, panel] = useElementSize<HTMLElement>()
  const [faceRef, face] = useElementSize<HTMLDivElement>()
  const isStacked = panel.width > 0 && panel.width < panel.height * 1.02
  const isWide = panel.width > panel.height * WIDE_ASPECT
  const hours = pad(now.getHours())
  const minutes = pad(now.getMinutes())

  return (
    <section
      ref={panelRef}
      className="clock"
      data-variant={isStacked ? "stacked" : isWide ? "wide" : undefined}
      role="timer"
      aria-label={`${hours}点${minutes}分`}
    >
      <div ref={faceRef} className="clock-face">
        <SkyNumerals
          lines={isStacked ? [hours, minutes] : [`${hours}:${minutes}`]}
          width={face.width}
          height={face.height}
          palette={sky.palette}
          discX={sky.discX}
          discY={sky.discY}
        />
      </div>

      <div className="clock-rail">
        <span className="clock-period">{getPeriod(now.getHours())}</span>
        {showSeconds && <Seconds />}
      </div>

      <div className="clock-info">
        <p className="clock-date">
          {now.getMonth() + 1}月{now.getDate()}日
          <span>{WEEK_DAYS[now.getDay()]}</span>
        </p>
        <p className="clock-lunar">
          {almanac.yearGanZhi}年 {almanac.lunarMonth}{almanac.lunarDay}
          <span>{getShichen(now.getHours())}</span>
        </p>
      </div>
    </section>
  )
}

/** Keeps the time in view on screens that do not show the full clock. */
export function ClockStrip({ now }: { now: Date }) {
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  return (
    <header className="clock-strip">
      <NumeralText text={time} className="clock-strip-time" />
      <span className="sr-only">{time}</span>
      <p>
        {now.getMonth() + 1}月{now.getDate()}日 <span>{WEEK_DAYS[now.getDay()]}</span>
      </p>
    </header>
  )
}
