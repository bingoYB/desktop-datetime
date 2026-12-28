"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { ArrowDown, ArrowUp, ChevronRight, MapPin, X } from "lucide-react"
import {
  DEFAULT_PREFERENCES,
  type DisplayPreferences,
  type ThemePreference,
} from "@/hooks/useDisplayPreferences"
import {
  PANEL_DESCRIPTIONS,
  PANEL_NAMES,
  type DashboardPage,
  type Density,
} from "@/lib/dashboard-layout"

const THEME_OPTIONS: Array<[value: ThemePreference, label: string]> = [
  ["dark", "深色"],
  ["light", "浅色"],
  ["auto", "随日出日落"],
]
const DENSITY_OPTIONS: Array<[value: Density, label: string]> = [
  ["compact", "紧凑"],
  ["default", "标准"],
  ["spacious", "宽松"],
]

function Switch({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="switch">
      <span className="switch-text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}

function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string
  name: string
  options: Array<[value: T, label: string]>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="segmented">
      <legend>{legend}</legend>
      <div>
        {options.map(([option, label]) => (
          <label key={option}>
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A live miniature of how the chosen content is split across screens. */
function ScreenPreview({ pages, aspectRatio }: { pages: DashboardPage[]; aspectRatio: number }) {
  return (
    <ol className="preview" aria-label={`当前设备上共 ${pages.length} 屏`}>
      {pages.map((page) => (
        <li key={page.key} style={{ aspectRatio, [aspectRatio > 1 ? "width" : "height"]: 148 }}>
          {page.hasClock && <span className="preview-clock">时间</span>}
          {page.columns.length > 0 && (
            <div className="preview-columns" data-fixed={page.hasClock && page.clockHeight === null}>
              {page.columns.map((column) => (
                <div key={column.panels[0].id} style={{ flexGrow: column.weight }}>
                  {column.panels.map((panel) => (
                    <span key={panel.id} style={{ flexGrow: panel.grow + 0.4 }}>
                      {PANEL_NAMES[panel.id]}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="settings-section">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: DisplayPreferences
  onChange: (patch: Partial<DisplayPreferences>) => void
  pages: DashboardPage[]
  aspectRatio: number
  cityName?: string
  onChooseCity?: () => void
}

export function SettingsModal({ isOpen, onClose, preferences, onChange, pages, aspectRatio, cityName, onChooseCity }: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { panels } = preferences

  useEffect(() => {
    const dialog = dialogRef.current
    if (isOpen && !dialog?.open) dialog?.showModal()
    if (!isOpen && dialog?.open) dialog.close()
  }, [isOpen])

  const movePanel = (index: number, offset: -1 | 1) => {
    const next = [...panels]
    const [panel] = next.splice(index, 1)
    next.splice(index + offset, 0, panel)
    onChange({ panels: next })
  }

  const togglePanel = (index: number, enabled: boolean) => {
    onChange({ panels: panels.map((panel, i) => (i === index ? { ...panel, enabled } : panel)) })
  }

  return (
    <dialog
      ref={dialogRef}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => {
        // Only the backdrop reports the dialog itself as the target.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="settings-body">
        <header className="settings-header">
          <h2 id="settings-title">显示设置</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭设置">
            <X />
          </button>
        </header>

        {onChooseCity && (
          <button type="button" className="city-setting" onClick={onChooseCity} aria-haspopup="dialog">
            <MapPin size={18} aria-hidden="true" />
            天气城市
            <span>{cityName || "自动定位"}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}

        <Section title="显示内容">
          <p className="settings-note">
            {pages.length > 1
              ? `这块屏幕会分成 ${pages.length} 屏，左右滑动切换。`
              : "所选内容在这块屏幕上一屏放得下。"}
          </p>
          <ScreenPreview pages={pages} aspectRatio={aspectRatio} />

          <ul className="settings-panels">
            <li>
              <Switch
                label="时间"
                hint="始终在第一屏，其余屏顶部显示小时钟"
                checked={preferences.showClock}
                onChange={(showClock) => onChange({ showClock })}
              />
            </li>
            {panels.map((panel, index) => (
              <li key={panel.id}>
                <Switch
                  label={PANEL_NAMES[panel.id]}
                  hint={PANEL_DESCRIPTIONS[panel.id]}
                  checked={panel.enabled}
                  onChange={(enabled) => togglePanel(index, enabled)}
                />
                <button type="button" className="icon-button" disabled={index === 0} onClick={() => movePanel(index, -1)} aria-label={`前移${PANEL_NAMES[panel.id]}`} title="前移">
                  <ArrowUp />
                </button>
                <button type="button" className="icon-button" disabled={index === panels.length - 1} onClick={() => movePanel(index, 1)} aria-label={`后移${PANEL_NAMES[panel.id]}`} title="后移">
                  <ArrowDown />
                </button>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="外观">
          <Segmented legend="主题" name="theme" options={THEME_OPTIONS} value={preferences.theme} onChange={(theme) => onChange({ theme })} />
          <Segmented legend="每屏内容" name="density" options={DENSITY_OPTIONS} value={preferences.density} onChange={(density) => onChange({ density })} />
        </Section>

        <Section title="运行">
          <Switch
            label="显示秒数"
            hint="关闭后时钟每分钟更新一次，更省电"
            checked={preferences.showSeconds}
            onChange={(showSeconds) => onChange({ showSeconds })}
          />
          <Switch
            label="省电模式"
            hint="关闭天气动效与过渡动画，适合长时间展示"
            checked={preferences.powerSaving}
            onChange={(powerSaving) => onChange({ powerSaving })}
          />
          <Switch
            label="天气动效"
            hint={preferences.powerSaving ? "关闭省电模式后可用" : "雨、雪、雾等动态背景"}
            checked={preferences.weatherEffects && !preferences.powerSaving}
            disabled={preferences.powerSaving}
            onChange={(weatherEffects) => onChange({ weatherEffects })}
          />
        </Section>

        {onChooseCity && (
          <p className="city-note">
            天气数据来自 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
            （<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>），
            气温取整，风速换算为风级。降水为近 15 分钟累计量。自动定位的地名来自{" "}
            <a href="https://photon.komoot.io/" target="_blank" rel="noreferrer">Photon</a> 和{" "}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>。
          </p>
        )}
        <button type="button" className="text-button" onClick={() => onChange(DEFAULT_PREFERENCES)}>
          恢复默认设置
        </button>
      </div>
    </dialog>
  )
}
