"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import dynamic from "next/dynamic"
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, SlidersHorizontal } from "lucide-react"
import { AlmanacPanel } from "@/components/AlmanacPanel"
import { CalendarPanel } from "@/components/CalendarPanel"
import { CityPicker, type CityPickerProps } from "@/components/CityPicker"
import { ClockPanel, ClockStrip } from "@/components/ClockPanel"
import { ForecastPanel } from "@/components/ForecastPanel"
import { SettingsModal } from "@/components/SettingsModal"
import { SkyPanel } from "@/components/SkyPanel"
import { WeatherPanel } from "@/components/WeatherPanel"
import { useAnimationAllowed } from "@/hooks/useAnimationAllowed"
import { useCalendar } from "@/hooks/useCalendar"
import { useDisplayPreferences } from "@/hooks/useDisplayPreferences"
import { useElementSize } from "@/hooks/useElementSize"
import { useFullscreen } from "@/hooks/useFullscreen"
import { useSky } from "@/hooks/useSky"
import type { WeatherData, WeatherStatus } from "@/hooks/useWeather"
import { startContainerQueryFallback } from "@/lib/container-query-fallback"
import { getLayoutMetrics, getPageLabel, packPages, type PanelId } from "@/lib/dashboard-layout"
import { getAlmanac } from "@/lib/lunar-calendar"
import { toChannels, type Coordinates } from "@/lib/sky"
import { resolveWeatherScene } from "@/lib/weather-scene"
import "./dashboard.css"

const WeatherBackdrop = dynamic(() => import("@/components/WeatherBackdrop"), { ssr: false })

interface DashboardProps {
  now: Date
  weather: WeatherData | null
  weatherStatus: WeatherStatus
  coordinates: Coordinates | null
  onRetryWeather: () => void
  location?: Omit<CityPickerProps, "onClose">
  stale?: boolean
}

export function Dashboard({ now, weather, weatherStatus, coordinates, onRetryWeather, location, stale }: DashboardProps) {
  const { preferences, updatePreferences } = useDisplayPreferences()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isChoosingCity, setIsChoosingCity] = useState(false)
  const openCityPicker = location ? () => setIsChoosingCity(true) : undefined
  const fullscreen = useFullscreen()
  const animationAllowed = useAnimationAllowed()

  // Panels only depend on the calendar day, not on every minute that passes.
  const dayKey = now.toDateString()
  const today = useMemo(() => new Date(dayKey), [dayKey])
  const calendar = useCalendar(today)
  const almanac = useMemo(() => getAlmanac(today), [today])

  const scene = weather?.today ? resolveWeatherScene(weather.today.icon) : "sunny"
  const sky = useSky(now, coordinates, scene, preferences.theme, location?.city?.timezone)
  const { palette } = sky

  useEffect(() => {
    if (!CSS.supports("container-type", "size")) void startContainerQueryFallback()
  }, [])

  /* ---------------------------------------------------------- screens */

  const [pagerRef, viewport] = useElementSize<HTMLDivElement>()
  const scroller = useRef<HTMLDivElement | null>(null)
  const setPager = useCallback((node: HTMLDivElement | null) => {
    scroller.current = node
    return pagerRef(node)
  }, [pagerRef])
  const currentPage = useRef(0)
  const [page, setPage] = useState(0)

  const forecast = weather?.forecast ?? []
  const isForecastMissing = forecast.length === 0
  const panels = useMemo(
    () =>
      preferences.panels
        // Without data the weather panel explains why; an empty chart adds nothing.
        .filter((panel) => panel.enabled && !(panel.id === "forecast" && isForecastMissing))
        .map((panel) => panel.id),
    [isForecastMissing, preferences.panels]
  )
  const pages = useMemo(
    () =>
      viewport.width > 0
        ? packPages({ panels, hasClock: preferences.showClock, density: preferences.density, ...viewport })
        : [],
    [panels, preferences.density, preferences.showClock, viewport]
  )
  const metrics = getLayoutMetrics(viewport.width, viewport.height, preferences.density)
  const activePage = Math.min(page, Math.max(pages.length - 1, 0))

  const goTo = useCallback((target: number) => {
    const node = scroller.current
    if (!node) return
    const index = Math.max(0, Math.min(target, node.childElementCount - 1))
    node.scrollTo({
      left: index * node.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    })
  }, [])

  const handleScroll = useCallback(() => {
    const node = scroller.current
    if (!node || node.clientWidth === 0) return
    const index = Math.round(node.scrollLeft / node.clientWidth)
    currentPage.current = index
    setPage(index)
  }, [])

  // Rotating or resizing changes the page width; stay on the same screen.
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ left: currentPage.current * viewport.width, behavior: "instant" })
  }, [viewport.width, pages.length])

  useEffect(() => {
    if (isSettingsOpen || isChoosingCity) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === "ArrowLeft") goTo(currentPage.current - 1)
      else if (event.key === "ArrowRight") goTo(currentPage.current + 1)
      else return
      event.preventDefault()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [goTo, isSettingsOpen, isChoosingCity])

  /* ----------------------------------------------------------- render */

  const renderPanel = (id: PanelId) => {
    switch (id) {
      case "weather":
        return (
          <WeatherPanel
            weather={weather}
            status={weatherStatus}
            onRetry={onRetryWeather}
            onChooseCity={openCityPicker}
            cityName={location?.cityName}
            stale={stale}
          />
        )
      case "forecast":
        return <ForecastPanel forecast={forecast} />
      case "calendar":
        return <CalendarPanel calendar={calendar} today={today.getDate()} />
      case "almanac":
        return <AlmanacPanel almanac={almanac} />
      case "sky":
        return <SkyPanel sky={sky} isEstimated={!coordinates} />
    }
  }

  const style = {
    "--sky-1": palette.stops[0],
    "--sky-2": palette.stops[1],
    "--sky-3": palette.stops[2],
    "--sky-4": palette.stops[3],
    "--ground": palette.ground,
    "--ground-rgb": toChannels(palette.ground),
    "--ink": palette.ink,
    "--ink-rgb": toChannels(palette.ink),
    "--ink-soft": palette.inkSoft,
    "--ink-faint": palette.inkFaint,
    "--accent": palette.accent,
    "--on-accent": palette.onAccent,
    "--weekend": palette.weekend,
    "--moon": palette.moon,
    "--bar": palette.bar,
    "--sheet": palette.sheet,
    "--scale": metrics.scale,
    "--page-padding": `${metrics.padding}px`,
    "--column-gap": `${metrics.columnGap}px`,
    "--row-gap": `${metrics.rowGap}px`,
    "--strip-height": `${metrics.stripHeight}px`,
  } as CSSProperties

  const showBackdrop = preferences.weatherEffects && !preferences.powerSaving && animationAllowed
  const showCredits = location && weather && pages[activePage]?.columns.some((column) =>
    column.panels.some(({ id }) => id === "weather" || id === "forecast")
  )

  return (
    <div
      className="dashboard"
      data-theme={palette.isDark ? "dark" : "light"}
      data-power-saving={preferences.powerSaving}
      style={style}
    >
      {showBackdrop && weather?.today && (
        <WeatherBackdrop icon={weather.today.icon} palette={palette} />
      )}

      <div
        ref={setPager}
        className="pager"
        onScroll={handleScroll}
        tabIndex={-1}
      >
        {pages.map((item, index) => (
          <section
            key={item.key}
            className="page"
            aria-label={getPageLabel(item)}
            inert={index !== activePage}
          >
            {item.hasClock ? (
              <div className="page-clock" style={item.clockHeight ? { flex: `0 0 ${item.clockHeight}px` } : undefined}>
                <ClockPanel now={now} sky={sky} almanac={almanac} showSeconds={preferences.showSeconds} />
              </div>
            ) : (
              preferences.showClock && <ClockStrip now={now} />
            )}

            {item.columns.length > 0 && (
              <div className="page-columns" data-fixed={item.hasClock && item.clockHeight === null}>
                {item.columns.map((column) => (
                  <div key={column.panels[0].id} className="page-column" style={{ flexGrow: column.weight }}>
                    {column.panels.map((panel) => (
                      <div key={panel.id} className="page-slot" style={{ flex: `${panel.grow} 1 ${panel.basis}px`, minHeight: `min(100%, ${panel.basis}px)` }}>
                        {renderPanel(panel.id)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        {viewport.width > 0 && pages.length === 0 && (
          <section className="page page-empty">
            <p>所有内容都已隐藏</p>
            <button type="button" className="text-button" onClick={() => setIsSettingsOpen(true)}>
              选择要显示的内容
            </button>
          </section>
        )}
      </div>

      <footer className="controls">
        {showCredits ? (
          <p className="weather-credits">
            {pages.length > 1 && <span className="controls-label">{getPageLabel(pages[activePage])}</span>}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
            {!location.city && location.cityName && (
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" aria-label="© OpenStreetMap contributors">© OSM</a>
            )}
          </p>
        ) : (
          <p className="controls-label">{pages.length > 1 && getPageLabel(pages[activePage])}</p>
        )}

        {pages.length > 1 ? (
          <nav className="controls-pages" aria-label="切换屏幕">
            <button type="button" className="icon-button" onClick={() => goTo(activePage - 1)} disabled={activePage === 0} aria-label="上一屏" title="上一屏">
              <ChevronLeft />
            </button>
            {pages.map((item, index) => (
              <button
                key={item.key}
                type="button"
                className="page-dot"
                onClick={() => goTo(index)}
                aria-label={`第 ${index + 1} 屏：${getPageLabel(item)}`}
                aria-current={index === activePage ? "page" : undefined}
                title={getPageLabel(item)}
              />
            ))}
            <button type="button" className="icon-button" onClick={() => goTo(activePage + 1)} disabled={activePage === pages.length - 1} aria-label="下一屏" title="下一屏">
              <ChevronRight />
            </button>
          </nav>
        ) : (
          <span />
        )}

        <div className="controls-actions">
          <button type="button" className="icon-button" onClick={() => setIsSettingsOpen(true)} aria-label="显示设置" title="显示设置">
            <SlidersHorizontal />
          </button>
          {fullscreen.isSupported && (
            <button
              type="button"
              className="icon-button"
              onClick={fullscreen.toggle}
              aria-label={fullscreen.isActive ? "退出全屏" : "进入全屏"}
              title={fullscreen.isActive ? "退出全屏" : "进入全屏"}
            >
              {fullscreen.isActive ? <Minimize2 /> : <Maximize2 />}
            </button>
          )}
        </div>
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        preferences={preferences}
        onChange={updatePreferences}
        pages={pages}
        aspectRatio={viewport.height > 0 ? viewport.width / viewport.height : 1.5}
        cityName={location?.cityName}
        onChooseCity={openCityPicker}
      />
      {isChoosingCity && location && (
        <CityPicker
          {...location}
          onClose={() => setIsChoosingCity(false)}
          onSelect={(city) => {
            location.onSelect(city)
            setIsChoosingCity(false)
          }}
        />
      )}
    </div>
  )
}
