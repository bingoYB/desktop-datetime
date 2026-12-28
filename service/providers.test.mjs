import { test } from "node:test"
import assert from "node:assert/strict"
import { getWeather, parseWeather } from "./index.ts"
import { readWeather, refreshWeather, weatherRefreshDelay } from "./weatherCache.ts"
import { readCity, reverseCity, searchCities } from "./cities.ts"
import { resolveWeatherScene } from "../lib/weather-scene.ts"

const coords = { latitude: 22.54554, longitude: 114.0683 }
const current = {
  temperature_2m: 0,
  apparent_temperature: -2.8,
  relative_humidity_2m: 55,
  is_day: 0,
  weather_code: 0,
  wind_speed_10m: 3.4,
  wind_direction_10m: 359,
  cloud_cover: 0,
  precipitation: 0.2,
  surface_pressure: 1000.6,
}
const daily = {
  time: Array.from({ length: 7 }, (_, i) => `2026-01-0${i + 1}`),
  temperature_2m_min: [-5.7, -6, -4, -1, 0, 1, 5],
  temperature_2m_max: [0, 1, 2, 3, 5, 6, 10],
  weather_code: [0, 2, 45, 61, 75, 95, 99],
}

test("a single, keyless browser request returns current conditions and seven days", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ current, daily }))
  const { today, forecast } = await getWeather(coords)
  assert.equal(fetch.mock.calls.length, 1)
  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(url.origin + url.pathname, "https://api.open-meteo.com/v1/forecast")
  assert.equal(url.searchParams.get("latitude"), "22.55")
  assert.equal(url.searchParams.get("longitude"), "114.07")
  assert.equal(url.searchParams.get("wind_speed_unit"), "ms")
  assert.equal(url.searchParams.get("timezone"), "auto")
  assert.equal(url.searchParams.get("forecast_days"), "7")
  assert.equal(url.searchParams.has("apikey"), false)
  assert.equal(options.credentials, "omit")
  assert.deepEqual(today, {
    temp: "0", feelsLike: "-3", text: "晴", icon: "150", windDir: "北风",
    windScale: "3", humidity: "55", cloud: "0", precip: "0.2", pressure: "1001",
  })
  assert.equal(forecast[0].tempMin, "-6")
  assert.equal(forecast[0].tempMax, "0")
  assert.deepEqual(forecast.map((day) => resolveWeatherScene(day.iconDay)), [
    "sunny", "partlyCloudy", "fog", "rain", "snow", "thunder", "thunder",
  ])
})

test("missing observations do not masquerade as zero, or shift tomorrow into today", () => {
  assert.throws(() => parseWeather({ current: { temperature_2m: null } }), /气温/)
  const result = parseWeather({
    current: { temperature_2m: 16, weather_code: 12345, precipitation: null },
    daily: { ...daily, temperature_2m_min: [null, -1, 2] },
  })
  assert.equal(result.today.precip, undefined)
  assert.equal(result.today.text, "未知")
  assert.deepEqual(result.forecast, [])
})

test("current data expires after 15 minutes without extending the four-hour forecast", async (t) => {
  const minute = 60_000
  const start = Date.parse("2026-01-01T08:07:23+08:00")
  let now = start
  t.mock.method(Date, "now", () => now)
  const requests = []
  t.mock.method(globalThis, "fetch", async (url) => {
    const full = url.searchParams.has("daily")
    requests.push(full ? "full" : "current")
    assert.equal(url.searchParams.has("current"), true)
    assert.equal(url.searchParams.get("forecast_days"), full ? "7" : null)
    return Response.json(full ? { current, daily } : { current: { ...current, temperature_2m: 13 } })
  })
  const key = "22.55,114.07/2026-01-01"
  const signal = new AbortController().signal
  assert.equal(weatherRefreshDelay(null, now), 0)
  const initial = await refreshWeather(coords, key, null, signal)
  assert.equal(weatherRefreshDelay(initial, start + 15 * minute - 1), 1)
  now += 15 * minute
  assert.equal(weatherRefreshDelay(initial, now), 0)
  const updated = await refreshWeather(coords, key, initial, signal)
  assert.equal(updated.report.today.temp, "13")
  assert.deepEqual(updated.report.forecast, initial.report.forecast)
  assert.equal(updated.time, now)
  assert.equal(updated.forecastTime, start)

  // Returning to the foreground off-cycle must not postpone the forecast.
  now = start + 235 * minute
  const resumed = await refreshWeather(coords, key, updated, signal)
  assert.equal(weatherRefreshDelay(resumed, now), 5 * minute)
  now += 5 * minute
  assert.equal(weatherRefreshDelay(resumed, now), 0)
  const full = await refreshWeather(coords, key, resumed, signal)
  assert.equal(full.forecastTime, now)
  assert.equal(full.time, now)
  assert.deepEqual(requests, ["full", "current", "current", "full"])
})

test("old combined caches migrate safely and another day or city always fetches its own forecast", async (t) => {
  const key = "22.55,114.07/2026-01-01"
  const time = Date.now()
  const cache = readWeather(JSON.stringify({ key, time, report: parseWeather({ current, daily }) }))
  assert.equal(cache.forecastTime, time)
  assert.equal(weatherRefreshDelay(cache, time - 1), 0)
  assert.equal(readWeather("invalid"), null)
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ current, daily }))
  const signal = new AbortController().signal
  await refreshWeather(coords, "22.55,114.07/2026-01-02", cache, signal)
  await refreshWeather({ latitude: 31, longitude: 121 }, "31.00,121.00/2026-01-01", cache, signal)
  assert.equal(fetch.mock.calls.length, 2)
  for (const { arguments: [url] } of fetch.mock.calls) assert.ok(url.searchParams.has("daily"))
})

test("search preserves distinct places with the same name and their time zones", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ results: [
    { ...coords, name: "深圳", country: "中国", admin1: "广东", admin2: "深圳", timezone: "Asia/Shanghai" },
    { latitude: 24.8, longitude: 118.4, name: "深圳", admin1: "福建", admin2: "泉州", country: "中国" },
    { latitude: 120, longitude: 0, name: "无效坐标" },
  ] }))
  const signal = new AbortController().signal
  assert.deepEqual(await searchCities("深", signal), [])
  const cities = await searchCities(" 深圳市 ", signal)
  assert.equal(fetch.mock.calls.length, 1)
  const [url] = fetch.mock.calls[0].arguments
  assert.equal(url.origin, "https://geocoding-api.open-meteo.com")
  assert.equal(url.searchParams.get("name"), "深圳")
  assert.equal(url.searchParams.get("language"), "zh")
  assert.deepEqual(cities.map((city) => city.region), ["广东 · 中国", "泉州 · 福建 · 中国"])
  assert.equal(cities[0].timezone, "Asia/Shanghai")
  assert.deepEqual(readCity(JSON.stringify(cities[0])), cities[0])
  assert.equal(readCity("invalid"), null)
  assert.equal(readCity(JSON.stringify({ ...cities[0], latitude: -100 })), null)
})

test("reverse lookup uses the city and district and ignores nearby POIs", async (t) => {
  const properties = { city: "深圳市", district: "福田区", name: "附近的银行" }
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ features: [{ properties }] }))
  assert.equal(await reverseCity(coords), "深圳市 福田区")
  const [url] = fetch.mock.calls[0].arguments
  assert.equal(url.origin, "https://photon.komoot.io")
  assert.equal(url.searchParams.get("lang"), "default")
  assert.equal(url.searchParams.get("lat"), "22.55")
  assert.equal(url.searchParams.get("lon"), "114.07")
})

test("cancelled requests do not fetch, and upstream failures retain their status", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 429 }))
  await assert.rejects(searchCities("杭州", AbortSignal.abort()), { name: "AbortError" })
  assert.equal(fetch.mock.calls.length, 0)
  await assert.rejects(getWeather(coords), /HTTP 429/)
})
