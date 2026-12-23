export type WeatherScene =
  | "sunny"
  | "clearNight"
  | "partlyCloudy"
  | "cloudy"
  | "rain"
  | "snow"
  | "thunder"
  | "fog"
  | "wind"

export const WEATHER_SCENES: WeatherScene[] = [
  "sunny",
  "clearNight",
  "partlyCloudy",
  "cloudy",
  "rain",
  "snow",
  "thunder",
  "fog",
  "wind",
]

/** Map a QWeather icon code to one of the scenes the UI knows how to paint. */
export function resolveWeatherScene(iconCode: string | undefined): WeatherScene {
  const code = Number.parseInt(iconCode ?? "", 10)

  if (Number.isNaN(code)) return "cloudy"
  if (code === 100 || code === 900) return "sunny"
  if (code === 150) return "clearNight"
  if ([101, 102, 103, 151, 152, 153].includes(code)) return "partlyCloudy"
  if (code === 104 || code === 154) return "cloudy"
  if (code === 302 || code === 303) return "thunder"
  if (code >= 300 && code < 400) return "rain"
  if ((code >= 400 && code < 500) || code === 901) return "snow"
  if ([503, 504, 507, 508].includes(code)) return "wind"
  if (code >= 500 && code < 516) return "fog"

  return "cloudy"
}
