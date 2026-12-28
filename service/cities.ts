import type { Coordinates } from "@/lib/sky"
import { requestJson } from "./request.ts"

export interface City extends Coordinates {
  name: string
  region: string
  timezone?: string
}

interface SearchResult extends Coordinates {
  name: string
  country?: string
  admin1?: string
  admin2?: string
  admin3?: string
  timezone?: string
}

function validCoordinates({ latitude, longitude }: Coordinates) {
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180
}

export function readCity(value: string): City | null {
  try {
    const city: City = JSON.parse(value)
    if (!city || !validCoordinates(city) || typeof city.name !== "string" || !city.name.trim() ||
        typeof city.region !== "string") return null
    return city
  } catch {
    return null
  }
}

export async function searchCities(query: string, signal: AbortSignal): Promise<City[]> {
  const name = query.trim().replace(/^([\u3400-\u9fff]{2,})市$/, "$1")
  if (name.length < 2) return []

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search")
  url.search = new URLSearchParams({ name, count: "10", language: "zh" }).toString()
  const { results } = await requestJson<{ results?: SearchResult[] }>(url, signal)
  return (results ?? []).filter((city) => city.name && validCoordinates(city)).map((city) => {
    const parts = [city.admin3, city.admin2, city.admin1, city.country]
    return {
      name: city.name,
      region: [...new Set(parts.filter((part) => part && part !== city.name))].join(" · "),
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone,
    }
  })
}

interface Address {
  city?: string
  district?: string
  county?: string
  state?: string
  locality?: string
}

/** Only look up an approximate area. The nearest feature's name may be a shop or a street. */
export async function reverseCity({ latitude, longitude }: Coordinates) {
  const url = new URL("https://photon.komoot.io/reverse")
  url.search = new URLSearchParams({
    lat: latitude.toFixed(2),
    lon: longitude.toFixed(2),
    lang: "default",
    limit: "1",
  }).toString()
  const data = await requestJson<{ features: Array<{ properties: Address }> }>(url)
  const address = data.features[0]?.properties
  if (!address) return ""
  const city = address.city || address.county || address.state
  const district = address.district || (!city && address.locality)
  return [...new Set([city, district].filter(Boolean))].join(" ")
}
