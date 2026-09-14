import { useEffect, useMemo, useState } from "react"

export interface ClockState {
  now: Date
  year: number
  month: number
  date: number
  day: number
  hours: string
  minutes: string
  seconds: string
  hour24: number
}

export function useClock(precision: "second" | "minute" | "day" = "second"): ClockState {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const stop = () => clearTimeout(timeoutId)
    const sync = () => {
      stop()
      if (document.visibilityState === "hidden") return

      const current = new Date()
      setNow(current)
      // 每次按墙上时间重新对齐；日期用本地午夜，兼容夏令时。
      const next = precision === "day"
        ? new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1).getTime()
        : (Math.floor(current.getTime() / (precision === "minute" ? 60000 : 1000)) + 1)
          * (precision === "minute" ? 60000 : 1000)
      timeoutId = setTimeout(sync, Math.max(1, next - Date.now()))
    }

    sync()
    document.addEventListener("visibilitychange", sync)
    window.addEventListener("focus", sync)
    window.addEventListener("pageshow", sync)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("focus", sync)
      window.removeEventListener("pageshow", sync)
    }
  }, [precision])

  return useMemo(() => {
    const hour24 = now.getHours()

    return {
      now,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      date: now.getDate(),
      day: now.getDay(),
      hours: hour24.toString().padStart(2, "0"),
      minutes: now.getMinutes().toString().padStart(2, "0"),
      seconds: now.getSeconds().toString().padStart(2, "0"),
      hour24,
    }
  }, [now])
}

