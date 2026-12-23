/**
 * Decides which panels share a screen. The rules only look at the space that is
 * available, never at a device name, so any size gets a sensible arrangement.
 */

export type PanelId = "weather" | "forecast" | "calendar" | "almanac" | "sky"
export type Density = "compact" | "default" | "spacious"

export const PANEL_IDS: PanelId[] = ["weather", "forecast", "calendar", "almanac", "sky"]

export const PANEL_NAMES: Record<PanelId, string> = {
  weather: "天气",
  forecast: "预报",
  calendar: "月历",
  almanac: "黄历",
  sky: "日月",
}

export const PANEL_DESCRIPTIONS: Record<PanelId, string> = {
  weather: "当前温度、体感、湿度与风",
  forecast: "未来七天的高低温走势",
  calendar: "农历、节气、节日与调休",
  almanac: "干支、宜忌与下一个节气",
  sky: "日出日落、昼长与月相",
}

interface PanelSpec {
  minWidth: number
  minHeight: number
  /** Minimum size on short screens, such as a phone held sideways. */
  shortWidth: number
  shortHeight: number
  columnWeight: number
  grow: number
}

const PANEL_SPECS: Record<PanelId, PanelSpec> = {
  weather: { minWidth: 280, minHeight: 128, shortWidth: 260, shortHeight: 100, columnWeight: 0.9, grow: 0.3 },
  forecast: { minWidth: 350, minHeight: 184, shortWidth: 270, shortHeight: 140, columnWeight: 1, grow: 1 },
  calendar: { minWidth: 500, minHeight: 296, shortWidth: 440, shortHeight: 220, columnWeight: 1.4, grow: 1.5 },
  almanac: { minWidth: 340, minHeight: 232, shortWidth: 320, shortHeight: 190, columnWeight: 1, grow: 1 },
  sky: { minWidth: 340, minHeight: 232, shortWidth: 270, shortHeight: 190, columnWeight: 1, grow: 1 },
}

const DENSITY_FACTOR: Record<Density, number> = { compact: 0.88, default: 1, spacious: 1.16 }
const NARROW_WIDTH = 600
const SHORT_HEIGHT = 400
const MAX_COLUMNS = 3

export interface LayoutMetrics {
  /** Page padding, gaps and header height in px. */
  padding: number
  columnGap: number
  rowGap: number
  stripHeight: number
  /** Type and spacing scale; 1 on a Surface Go, larger on bigger screens. */
  scale: number
}

export interface PanelSlot {
  id: PanelId
  grow: number
  basis: number
}

export interface PageColumn {
  weight: number
  panels: PanelSlot[]
}

export interface DashboardPage {
  key: string
  hasClock: boolean
  /** Height of the clock in px; null lets it fill what the panels leave over. */
  clockHeight: number | null
  columns: PageColumn[]
}

export function getLayoutMetrics(width: number, height: number, density: Density): LayoutMetrics {
  const factor = DENSITY_FACTOR[density]
  const fit = Math.min(width / 1280, height / 800)
  const scale = fit > 1 ? 1 + (fit - 1) * 0.6 : 1
  const isNarrow = width < NARROW_WIDTH
  const isShort = height < SHORT_HEIGHT + 60

  return {
    padding: Math.round((isNarrow ? 20 : isShort ? 24 : 34 * scale) * factor),
    columnGap: Math.round((isNarrow || isShort ? 28 : 44 * scale) * factor),
    rowGap: Math.round((isNarrow || isShort ? 20 : 26 * scale) * factor),
    stripHeight: isShort ? 34 : Math.round((isNarrow ? 48 : 62) * scale),
    scale,
  }
}

interface RegionColumn {
  minWidth: number
  minHeight: number
  panels: PanelId[]
}

export function packPages(options: {
  panels: PanelId[]
  hasClock: boolean
  width: number
  height: number
  density: Density
}): DashboardPage[] {
  const { panels, hasClock, density } = options
  const metrics = getLayoutMetrics(options.width, options.height, density)
  const width = options.width - metrics.padding * 2
  const height = options.height - metrics.padding
  const isNarrow = options.width < NARROW_WIDTH
  const isShort = height < SHORT_HEIGHT
  const isPortrait = height > width
  const size = metrics.scale * DENSITY_FACTOR[density]

  const minWidth = (id: PanelId) => {
    const spec = PANEL_SPECS[id]
    return Math.min(width, isShort ? spec.shortWidth : spec.minWidth * size)
  }
  const minHeight = (id: PanelId) => {
    const spec = PANEL_SPECS[id]
    return isShort ? spec.shortHeight : spec.minHeight * size
  }

  /** Fill top to bottom, then left to right, and report what did not fit. */
  const fill = (queue: PanelId[], regionHeight: number, force: boolean) => {
    const columns: RegionColumn[] = []
    const rest = [...queue]
    let usedWidth = 0

    while (rest.length > 0) {
      const id = rest[0]
      const column = columns.at(-1)

      if (column) {
        const stackedHeight = column.minHeight + metrics.rowGap + minHeight(id)
        const stackedWidth = Math.max(column.minWidth, minWidth(id))
        if (stackedHeight <= regionHeight && usedWidth - column.minWidth + stackedWidth <= width) {
          usedWidth += stackedWidth - column.minWidth
          column.minWidth = stackedWidth
          column.minHeight = stackedHeight
          column.panels.push(id)
          rest.shift()
          continue
        }
      }

      const nextWidth = usedWidth + (column ? metrics.columnGap : 0) + minWidth(id)
      const fitsHeight = minHeight(id) <= regionHeight || (force && !column)
      if (columns.length >= MAX_COLUMNS || nextWidth > width || !fitsHeight) break

      usedWidth = nextWidth
      columns.push({ minWidth: minWidth(id), minHeight: minHeight(id), panels: [id] })
      rest.shift()
    }

    return { columns, rest, usedWidth }
  }

  /** On a full landscape page, side by side reads better than wide, shallow rows. */
  const spread = (columns: RegionColumn[], usedWidth: number) => {
    const result = [...columns]
    let total = usedWidth
    for (let index = 0; index < result.length && result.length < MAX_COLUMNS; index += 1) {
      const column = result[index]
      const last = column.panels.at(-1)!
      const isWeatherPair = column.panels.length === 2 && column.panels[0] === "weather"
      if (column.panels.length < 2 || isWeatherPair) continue
      if (total + metrics.columnGap + minWidth(last) > width) continue

      total += metrics.columnGap + minWidth(last)
      result.splice(index, 1,
        { ...column, panels: column.panels.slice(0, -1) },
        { minWidth: minWidth(last), minHeight: minHeight(last), panels: [last] }
      )
      index -= 1
    }
    return result
  }

  const toColumns = (columns: RegionColumn[]): PageColumn[] =>
    columns.map((column) => ({
      weight: Math.max(...column.panels.map((id) => PANEL_SPECS[id].columnWeight)),
      panels: column.panels.map((id) => ({
        id,
        // Flex shares below 1 would leave part of the column empty.
        grow: column.panels.length === 1 ? 1 : PANEL_SPECS[id].grow,
        basis: Math.round(minHeight(id)),
      })),
    }))

  const pages: DashboardPage[] = []
  let queue = [...panels]

  if (hasClock) {
    // Prefer a large clock; shrink it only if that brings more panels on screen.
    const shares = isShort || queue.length === 0
      ? []
      : isNarrow
        ? [0.56, 0.5]
        : isPortrait
          ? [0.27]
          : [0.44, 0.41, 0.38, 0.35]
    let best: { columns: RegionColumn[]; rest: PanelId[]; clockHeight: number } | null = null

    for (const share of shares) {
      const clockHeight = Math.round(height * share)
      const { columns, rest } = fill(queue, height - clockHeight - metrics.rowGap, false)
      if (columns.length > 0 && (!best || rest.length < best.rest.length)) {
        best = { columns, rest, clockHeight }
      }
    }

    pages.push({
      key: "clock",
      hasClock: true,
      clockHeight: best && !isNarrow ? best.clockHeight : null,
      columns: best ? toColumns(best.columns) : [],
    })
    if (best) queue = best.rest
  }

  const pageHeight = height - (hasClock ? metrics.stripHeight + metrics.rowGap : 0)
  while (queue.length > 0) {
    const { columns, rest, usedWidth } = fill(queue, pageHeight, true)
    const arranged = isPortrait ? columns : spread(columns, usedWidth)
    pages.push({
      key: arranged.flatMap((column) => column.panels).join("-"),
      hasClock: false,
      clockHeight: null,
      columns: toColumns(arranged),
    })
    queue = rest
  }

  return pages
}

export function getPageLabel(page: DashboardPage): string {
  const names = page.columns.flatMap((column) => column.panels.map((panel) => PANEL_NAMES[panel.id]))
  return (page.hasClock ? ["时间", ...names] : names).join(" · ")
}
