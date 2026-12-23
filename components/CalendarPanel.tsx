import { ChevronLeft, ChevronRight } from "lucide-react"
import type { CalendarState } from "@/hooks/useCalendar"

const WEEK_DAYS = ["日", "一", "二", "三", "四", "五", "六"]
const HOLIDAY_MARKS = { rest: "休", work: "班" } as const

interface CalendarPanelProps {
  calendar: CalendarState
  today: number
}

export function CalendarPanel({ calendar, today }: CalendarPanelProps) {
  const { calendars, leadingEmptyCount, monthTitle, isCurrentMonth, prevMonth, nextMonth, resetToToday } = calendar
  const rows = Math.ceil((leadingEmptyCount + calendars.length) / 7)

  return (
    <section className="panel calendar" aria-label={monthTitle}>
      <header className="calendar-header">
        <h2>{monthTitle}</h2>
        <div className="calendar-nav">
          {!isCurrentMonth && (
            <button type="button" className="text-button" onClick={resetToToday}>
              回到今天
            </button>
          )}
          <button type="button" className="icon-button" onClick={prevMonth} aria-label="上一月" title="上一月">
            <ChevronLeft />
          </button>
          <button type="button" className="icon-button" onClick={nextMonth} aria-label="下一月" title="下一月">
            <ChevronRight />
          </button>
        </div>
      </header>

      <div className="calendar-week" aria-hidden="true">
        {WEEK_DAYS.map((name, index) => (
          <span key={name} data-weekend={index === 0 || index === 6}>
            {name}
          </span>
        ))}
      </div>

      <ol className="calendar-grid" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
        {calendars.map((item, index) => {
          const isToday = isCurrentMonth && item.day === today
          return (
            <li
              key={item.day}
              className="day"
              style={index === 0 ? { gridColumnStart: leadingEmptyCount + 1 } : undefined}
              data-today={isToday}
              data-past={isCurrentMonth && item.day < today}
              data-weekend={item.week === 0 || item.week === 6}
              data-kind={item.labelKind}
              aria-current={isToday ? "date" : undefined}
              title={item.detail}
            >
              <div className="day-body">
                <span className="day-number">
                  {item.day}
                  {item.holiday && (
                    <sup data-holiday={item.holiday}>{HOLIDAY_MARKS[item.holiday]}</sup>
                  )}
                </span>
                <span className="day-label">{item.label}</span>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
