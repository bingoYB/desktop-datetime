import { useEffect, useRef, useState } from "react"
import { Check, LocateFixed, MapPin, Search, X } from "lucide-react"
import { useRequest } from "ahooks"
import { searchCities, type City } from "@/service/cities"

export interface CityPickerProps {
  city: City | null
  cityName: string
  onSelect: (city: City | null) => void
  onClose: () => void
}

export function CityPicker({ city, cityName, onSelect, onClose }: CityPickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [input, setInput] = useState("")
  const [composing, setComposing] = useState(false)
  const query = composing ? "" : input.trim()
  const { run, cancel, refresh, params, data, loading, error } = useRequest(searchCities, {
    manual: true,
    onError: () => { /* Reported alongside the search field. */ },
  })

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector("input")?.focus()
    return () => node.close()
  }, [])

  useEffect(() => {
    if (query.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => run(query, controller.signal), 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
      cancel()
    }
  }, [query, run, cancel])

  const searching = query.length >= 2
  const pending = loading || params[0] !== query
  const results = searching && !pending && !error ? data ?? [] : []

  return (
    <dialog
      className="city-picker"
      ref={dialog}
      aria-labelledby="city-title"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="city-body">
        <header className="settings-header">
          <h2 id="city-title">选择城市</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭城市选择">
            <X />
          </button>
        </header>
        <label className="city-search">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            aria-label="搜索城市"
            autoComplete="off"
            placeholder="搜索城市，如深圳"
            value={input}
            maxLength={80}
            onChange={(event) => setInput(event.target.value)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing && results.length === 1) onSelect(results[0])
            }}
          />
        </label>
        {searching ? (
          <div className="city-results" aria-live="polite" aria-busy={pending}>
            {pending ? <p>正在搜索…</p> : error ? (
              <p>搜索失败（{error.message}） <button type="button" className="text-button" onClick={refresh}>重试</button></p>
            ) : results.length === 0 ? <p>没有找到该城市，试试其他名称或拼音</p> : (
              <ul aria-label="搜索结果">
                {results.map((result) => (
                  <li key={`${result.name},${result.latitude},${result.longitude}`}>
                    <button type="button" className="city-option" onClick={() => onSelect(result)}>
                      <MapPin size={18} aria-hidden="true" />
                      <span>{result.name}<small>{result.region}</small></span>
                      {city?.latitude === result.latitude && city.longitude === result.longitude && <Check size={19} aria-label="已选中" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="city-results">
            {query && <p>请输入至少两个字</p>}
            {city && (
              <div className="city-option">
                <MapPin size={18} aria-hidden="true" />
                <span>{city.name}<small>{city.region}</small></span>
                <Check size={19} aria-label="已选中" />
              </div>
            )}
            <button type="button" className="city-option" onClick={() => onSelect(null)}>
              <LocateFixed size={18} aria-hidden="true" />
              <span>使用自动定位<small>{!city && cityName ? cityName : "根据设备位置获取天气"}</small></span>
              {!city && <Check size={19} aria-label="已选中" />}
            </button>
          </div>
        )}
        <p className="city-note">
          天气和日月按城市当地时间显示，时钟和日历保留设备时间。<br />
          城市搜索由 <a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noreferrer">Open-Meteo</a> 和 <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> 提供。
        </p>
      </div>
    </dialog>
  )
}
