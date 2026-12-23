import { useMemo } from "react"
import { useRequest } from "ahooks"
import { getLocation } from "@/lib/utils"
import {
  get7DaysWeather,
  getTodayWeather,
  getCityList,
  type WeatherForecastDay,
  type WeatherNow,
} from "@/service"

const POLLING_INTERVAL = 4 * 60 * 60 * 1000

export interface WeatherData {
  today: WeatherNow | null
  forecast: WeatherForecastDay[]
  cityName: string
}

export type WeatherStatus = "locating" | "no-location" | "loading" | "ready" | "error"

export function useWeather(refreshDeps: Array<string | number> = []) {
  const {
    data: coordinates,
    loading: locating,
    refresh: refreshLocation,
  } = useRequest(getLocation)
  const location = coordinates ? `${coordinates.longitude},${coordinates.latitude}` : null

  const {
    data: weather,
    loading,
    refresh: refreshWeather,
  } = useRequest(
    async (): Promise<WeatherData | null> => {
      if (!location) return null

      const [today, forecast, cityList] = await Promise.all([
        getTodayWeather(location),
        get7DaysWeather(location),
        getCityList(location),
      ])

      const city = cityList[0]
      const cityName = !city
        ? ""
        : city.adm2 && city.adm2 !== city.name
          ? `${city.adm2} ${city.name}`
          : city.name

      return { today, forecast, cityName }
    },
    {
      ready: Boolean(location),
      refreshDeps: [location ?? "", ...refreshDeps],
      pollingInterval: POLLING_INTERVAL,
      pollingWhenHidden: false,
      pollingErrorRetryCount: 2,
    }
  )

  return useMemo(() => {
    const status: WeatherStatus = weather?.today
      ? "ready"
      : !location
        ? locating ? "locating" : "no-location"
        : loading ? "loading" : "error"

    return {
      weather: weather ?? null,
      status,
      coordinates: coordinates ?? null,
      retry: location ? refreshWeather : refreshLocation,
    }
  }, [coordinates, loading, locating, location, refreshLocation, refreshWeather, weather])
}
