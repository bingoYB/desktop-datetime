import { HolidayUtil, Lunar, Solar } from "lunar-typescript"

export interface CalendarDayItem {
  day: number
  week: number
  /** Festival, solar term or lunar date, whichever matters most that day. */
  label: string
  labelKind: "festival" | "term" | "lunar"
  /** Statutory day off or make-up workday in mainland China. */
  holiday: "rest" | "work" | null
  /** Everything known about the day, for tooltips and screen readers. */
  detail: string
}

export interface Almanac {
  lunarMonth: string
  lunarDay: string
  yearGanZhi: string
  monthGanZhi: string
  dayGanZhi: string
  zodiac: string
  yi: string[]
  ji: string[]
  clash: string
  /** Set when today itself is a solar term. */
  currentTerm: string | null
  nextTerm: { name: string; days: number }
}

/** Longer names are truncated in a day cell, so they only appear in the detail. */
const MAX_MINOR_FESTIVAL_LENGTH = 3
const SHICHEN = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]

export function normalizeYearMonth(year: number, month: number): { year: number; month: number } {
  const date = new Date(year, Math.floor(month) - 1, 1)
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  }
}

function getLunarText(lunar: Lunar): string {
  return lunar.getDay() === 1 ? `${lunar.getMonthInChinese()}月` : lunar.getDayInChinese()
}

function describeDay(solar: Solar): Pick<CalendarDayItem, "label" | "labelKind" | "detail"> {
  const lunar = solar.getLunar()
  const major = [...solar.getFestivals(), ...lunar.getFestivals()]
  const minor = [...solar.getOtherFestivals(), ...lunar.getOtherFestivals()]
  const term = lunar.getJieQi()
  const lunarDate = `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
  const detail = [lunarDate, term, ...major, ...minor].filter(Boolean).join("，")

  const festival = major[0] ?? minor.find((name) => name.length <= MAX_MINOR_FESTIVAL_LENGTH)
  if (festival) return { label: festival, labelKind: "festival", detail }
  if (term) return { label: term, labelKind: "term", detail }
  return { label: getLunarText(lunar), labelKind: "lunar", detail }
}

export function getMonthCalendar(rawYear: number, rawMonth: number): CalendarDayItem[] {
  const { year, month } = normalizeYearMonth(rawYear, rawMonth)
  const daysInMonth = new Date(year, month, 0).getDate()

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1
    const week = new Date(year, month - 1, day).getDay()

    try {
      const holiday = HolidayUtil.getHoliday(year, month, day)
      return {
        day,
        week,
        ...describeDay(Solar.fromYmd(year, month, day)),
        holiday: holiday ? (holiday.isWork() ? "work" : "rest") : null,
      }
    } catch {
      return { day, week, label: "", labelKind: "lunar", holiday: null, detail: "" }
    }
  })
}

function normalizeActions(items: string[]): string[] {
  return items.filter((item) => item && item !== "无")
}

export function getAlmanac(date: Date): Almanac {
  const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate())
  const lunar = solar.getLunar()
  const next = lunar.getNextJieQi(true)

  return {
    lunarMonth: `${lunar.getMonthInChinese()}月`,
    lunarDay: lunar.getDayInChinese(),
    yearGanZhi: lunar.getYearInGanZhi(),
    monthGanZhi: lunar.getMonthInGanZhi(),
    dayGanZhi: lunar.getDayInGanZhi(),
    zodiac: lunar.getYearShengXiao(),
    yi: normalizeActions(lunar.getDayYi()),
    ji: normalizeActions(lunar.getDayJi()),
    clash: `冲${lunar.getDayChongDesc().replace(/^\(.*?\)/, "")} 煞${lunar.getDaySha()}`,
    currentTerm: lunar.getJieQi() || null,
    nextTerm: { name: next.getName(), days: next.getSolar().subtract(solar) },
  }
}

/** Traditional double-hour, e.g. 09:00–10:59 is 巳时. */
export function getShichen(hour: number): string {
  return `${SHICHEN[Math.floor(((hour + 1) % 24) / 2)]}时`
}
