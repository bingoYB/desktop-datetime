import type { WeatherScene } from "@/lib/weather-scene"

/**
 * Everything the UI knows about the sky: where the sun and moon are, and which
 * colours that produces. The weather API does not return sunrise, sunset or
 * moon data, so all of it is computed locally and works offline.
 */

const RAD = Math.PI / 180
const DAY_MS = 86_400_000
const SYNODIC_MONTH = 29.530588853
/** Altitude of the sun's centre at sunrise/sunset, including refraction. */
const HORIZON_ALTITUDE = -0.833
const SAMPLES_PER_DAY = 144

export interface Coordinates {
  latitude: number
  longitude: number
}

export interface SolarDay {
  /** Minutes since local midnight, or null during polar day/night. */
  sunrise: number | null
  sunset: number | null
  noon: number
  maxAltitude: number
  /** Sun altitude in degrees, sampled evenly from 00:00 to 24:00. */
  curve: number[]
}

export interface MoonState {
  /** 0 = new moon, 0.5 = full moon. */
  phase: number
  illumination: number
  name: string
}

export function getSunAltitude(time: number, { latitude, longitude }: Coordinates): number {
  const d = time / DAY_MS - 10957.5
  const meanAnomaly = (357.529 + 0.98560028 * d) * RAD
  const meanLongitude = 280.459 + 0.98564736 * d
  const eclipticLongitude =
    (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * RAD
  const obliquity = (23.439 - 0.00000036 * d) * RAD
  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLongitude),
    Math.cos(eclipticLongitude)
  )
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude))
  const siderealAngle = ((18.697374558 + 24.06570982441908 * d) * 15 + longitude) * RAD
  const hourAngle = siderealAngle - rightAscension

  return (
    Math.asin(
      Math.sin(latitude * RAD) * Math.sin(declination) +
        Math.cos(latitude * RAD) * Math.cos(declination) * Math.cos(hourAngle)
    ) / RAD
  )
}

/** Without a position, the time zone still gives a usable longitude. */
export function getFallbackCoordinates(date: Date): Coordinates {
  return { latitude: 32, longitude: (-date.getTimezoneOffset() / 60) * 15 }
}

export function getSolarDay(midnight: number, coordinates: Coordinates): SolarDay {
  const step = 1440 / SAMPLES_PER_DAY
  const curve = Array.from({ length: SAMPLES_PER_DAY + 1 }, (_, index) =>
    getSunAltitude(midnight + index * step * 60_000, coordinates)
  )

  let sunrise: number | null = null
  let sunset: number | null = null
  let noonIndex = 0

  curve.forEach((altitude, index) => {
    if (altitude > curve[noonIndex]) noonIndex = index
    if (index === 0) return

    const previous = curve[index - 1]
    if (previous < HORIZON_ALTITUDE === altitude < HORIZON_ALTITUDE) return

    const crossing = (index - 1 + (HORIZON_ALTITUDE - previous) / (altitude - previous)) * step
    if (altitude > previous) sunrise ??= crossing
    else sunset = crossing
  })

  return {
    sunrise,
    sunset,
    noon: sunrise !== null && sunset !== null ? (sunrise + sunset) / 2 : noonIndex * step,
    maxAltitude: curve[noonIndex],
    curve,
  }
}

const MOON_PHASES: Array<[limit: number, name: string]> = [
  [0.045, "新月"],
  [0.216, "蛾眉月"],
  [0.284, "上弦月"],
  [0.455, "盈凸月"],
  [0.545, "满月"],
  [0.716, "亏凸月"],
  [0.784, "下弦月"],
  [0.955, "残月"],
  [1, "新月"],
]

export function getMoonState(date: Date): MoonState {
  // Julian date of a reference new moon: 2000-01-06.
  const cycles = (date.getTime() / DAY_MS + 2440587.5 - 2451550.1) / SYNODIC_MONTH
  const phase = cycles - Math.floor(cycles)

  return {
    phase,
    illumination: (1 - Math.cos(phase * 2 * Math.PI)) / 2,
    name: MOON_PHASES.find(([limit]) => phase <= limit)?.[1] ?? "新月",
  }
}

export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes)
  const hours = Math.floor(total / 60) % 24
  return `${String(hours).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}

/* ------------------------------------------------------------------ colour */

type Lab = [l: number, a: number, b: number]
type Lch = [l: number, c: number, h: number]
/** Four stops, zenith to horizon. */
type SkyStops = [Lab, Lab, Lab, Lab]

interface SkyKeyframe {
  altitude: number
  stops: SkyStops
}

function lab([l, c, h]: Lch): Lab {
  return [l, c * Math.cos(h * RAD), c * Math.sin(h * RAD)]
}

function keyframe(altitude: number, ...stops: [Lch, Lch, Lch, Lch]): SkyKeyframe {
  return { altitude, stops: stops.map(lab) as SkyStops }
}

const NIGHT = keyframe(-15, [0.57, 0.12, 268], [0.67, 0.11, 264], [0.8, 0.075, 256], [0.93, 0.03, 245])
const HIGH_DAY = keyframe(26, [0.67, 0.145, 249], [0.77, 0.12, 240], [0.87, 0.07, 228], [0.96, 0.03, 205])

/** Keyed by sun altitude rather than clock time, so seasons and latitude just work. */
const MORNING: SkyKeyframe[] = [
  NIGHT,
  keyframe(-9, [0.56, 0.13, 272], [0.64, 0.12, 284], [0.75, 0.1, 312], [0.87, 0.07, 35]),
  keyframe(-3, [0.6, 0.12, 262], [0.71, 0.1, 285], [0.81, 0.11, 22], [0.89, 0.12, 72]),
  keyframe(1, [0.66, 0.12, 252], [0.78, 0.07, 240], [0.87, 0.1, 82], [0.8, 0.165, 48]),
  keyframe(10, [0.68, 0.135, 248], [0.79, 0.095, 236], [0.89, 0.05, 210], [0.94, 0.085, 92]),
  HIGH_DAY,
]

const EVENING: SkyKeyframe[] = [
  NIGHT,
  keyframe(-9, [0.54, 0.135, 274], [0.61, 0.14, 292], [0.7, 0.13, 335], [0.81, 0.11, 32]),
  keyframe(-3, [0.53, 0.145, 277], [0.61, 0.16, 318], [0.7, 0.175, 14], [0.82, 0.15, 58]),
  keyframe(1, [0.59, 0.14, 268], [0.67, 0.14, 330], [0.76, 0.17, 38], [0.87, 0.15, 80]),
  keyframe(10, [0.67, 0.135, 250], [0.79, 0.085, 238], [0.88, 0.09, 92], [0.86, 0.14, 72]),
  HIGH_DAY,
]

/** Weather washes the colour out (chroma) or pulls it towards a hue. */
const WEATHER_GRADE: Record<WeatherScene, { chroma: number; lift: number; hue?: number }> = {
  sunny: { chroma: 1, lift: 0 },
  clearNight: { chroma: 1, lift: 0 },
  partlyCloudy: { chroma: 0.86, lift: 0.01 },
  wind: { chroma: 0.8, lift: 0.01 },
  cloudy: { chroma: 0.42, lift: 0.01, hue: 250 },
  rain: { chroma: 0.55, lift: -0.02, hue: 246 },
  snow: { chroma: 0.34, lift: 0.05, hue: 235 },
  fog: { chroma: 0.26, lift: 0.02, hue: 240 },
  thunder: { chroma: 0.72, lift: -0.03, hue: 292 },
}

function mix(from: Lab, to: Lab, amount: number): Lab {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ]
}

function withChroma(color: Lab, lightness: number, chroma: number): Lab {
  const current = Math.hypot(color[1], color[2]) || 1
  return [lightness, (color[1] / current) * chroma, (color[2] / current) * chroma]
}

function toHex([l, a, b]: Lab): string {
  const lp = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const mp = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const sp = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const channels = [
    4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp,
    -1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp,
    -0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp,
  ]

  return `#${channels
    .map((channel) => {
      const linear = Math.min(1, Math.max(0, channel))
      const encoded = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
      return Math.round(encoded * 255).toString(16).padStart(2, "0")
    })
    .join("")}`
}

/** Channels of a hex colour, ready for `rgb(<channels> / <alpha>)`. */
export function toChannels(hex: string): string {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)).join(" ")
}

/** Same as `color-mix(in srgb, …)`, which Safari only knows from 16.2. */
function mixHex(color: string, share: number, other: string): string {
  const others = toChannels(other).split(" ").map(Number)
  const channels = toChannels(color).split(" ").map((channel, index) =>
    Math.round(Number(channel) * share + others[index] * (1 - share))
  )
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
}

function sampleKeyframes(keyframes: SkyKeyframe[], altitude: number): SkyStops {
  const next = keyframes.findIndex((frame) => frame.altitude >= altitude)
  if (next === 0) return keyframes[0].stops
  if (next === -1) return keyframes[keyframes.length - 1].stops

  const from = keyframes[next - 1]
  const to = keyframes[next]
  const amount = (altitude - from.altitude) / (to.altitude - from.altitude)
  return from.stops.map((stop, index) => mix(stop, to.stops[index], amount)) as SkyStops
}

export interface SkyPalette {
  isDark: boolean
  stops: [string, string, string, string]
  /** Colour of the sun or moon disc, and how visible it is through the weather. */
  disc: string
  discOpacity: number
  ground: string
  ink: string
  inkSoft: string
  inkFaint: string
  accent: string
  onAccent: string
  weekend: string
  moon: string
  /** Temperature bars of the forecast. */
  bar: string
  /** Background of the settings. */
  sheet: string
}

export function getSkyPalette(
  altitude: number,
  isMorning: boolean,
  scene: WeatherScene,
  isDark: boolean
): SkyPalette {
  const grade = WEATHER_GRADE[scene]
  const graded = sampleKeyframes(isMorning ? MORNING : EVENING, altitude).map((stop) => {
    const chroma = Math.hypot(stop[1], stop[2]) * grade.chroma
    const tinted =
      grade.hue === undefined ? stop : mix(stop, lab([stop[0], Math.hypot(stop[1], stop[2]), grade.hue]), 0.6)
    return withChroma(tinted, stop[0] + grade.lift, chroma)
  }) as SkyStops

  // On paper the same sky has to be printed darker to stay legible.
  const stops = isDark
    ? graded
    : (graded.map((stop) =>
        withChroma(
          stop,
          0.475 + (stop[0] - 0.53) * 0.56,
          Math.max(Math.hypot(stop[1], stop[2]) * 1.2, 0.105 * grade.chroma)
        )
      ) as SkyStops)

  const isNight = altitude < -6
  const isLow = altitude < 8
  const disc: Lch = isNight
    ? isDark ? [0.98, 0.012, 240] : [0.9, 0.05, 95]
    : isDark
      ? isLow ? [0.93, 0.12, 84] : [0.99, 0.045, 98]
      : isLow ? [0.86, 0.165, 86] : [0.89, 0.15, 94]

  const daylight = Math.min(1, Math.max(0, (altitude + 8) / 30))

  // Around noon the horizon is almost white, so lean on whichever low stop has colour.
  const [low, horizon] = [graded[2], graded[3]]
  const lowWeight = Math.hypot(low[1], low[2])
  const horizonWeight = Math.hypot(horizon[1], horizon[2])
  // Darkened gold turns brown on paper, so the light theme stays with the redder stop.
  const accentBase = isDark ? mix(low, horizon, horizonWeight / (lowWeight + horizonWeight || 1)) : low
  const accentChroma = Math.max(0.115 * Math.sqrt(grade.chroma), Math.hypot(accentBase[1], accentBase[2]))

  const sky = stops.map(toHex) as SkyPalette["stops"]
  const ground = toHex(
    isDark
      ? withChroma(graded[1], 0.148 + daylight * 0.03, 0.016 + daylight * 0.008)
      : withChroma(graded[2], 0.945 + daylight * 0.025, 0.012)
  )
  const ink = toHex(withChroma(graded[1], isDark ? 0.965 : 0.23, isDark ? 0.006 : 0.03))
  const accent = toHex(withChroma(accentBase, isDark ? 0.84 : 0.51, accentChroma))

  return {
    isDark,
    stops: sky,
    disc: toHex(lab(disc)),
    discOpacity: grade.chroma >= 0.8 ? 1 : isDark ? (grade.chroma >= 0.5 ? 0.3 : 0.16) : 0,
    ground,
    ink,
    inkSoft: toHex(withChroma(graded[1], isDark ? 0.765 : 0.45, isDark ? 0.018 : 0.03)),
    inkFaint: toHex(withChroma(graded[1], isDark ? 0.6 : 0.56, isDark ? 0.02 : 0.026)),
    accent,
    onAccent: toHex(withChroma(graded[0], isDark ? 0.2 : 0.99, isDark ? 0.05 : 0.004)),
    weekend: mixHex(accent, 0.8, ink),
    moon: isDark ? mixHex(ink, 0.88, sky[2]) : sky[0],
    bar: mixHex(ink, 0.34, ground),
    sheet: mixHex(ink, 0.06, ground),
  }
}
