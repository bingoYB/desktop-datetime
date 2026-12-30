import { useId } from "react"
import { layoutNumerals, measureNumerals, type Glyph, type NumeralLayout } from "@/lib/numerals"
import type { SkyPalette } from "@/lib/sky"

const CLOCK_WEIGHT = 0.255

function ColonDots({ glyph, stroke, paint }: { glyph: Glyph; stroke: number; paint: string }) {
  const size = glyph.width
  return (
    <>
      {[0.3, 0.7].map((position) => (
        <rect
          key={position}
          x={glyph.x}
          y={glyph.y + glyph.height * position - size / 2}
          width={size}
          height={size}
          rx={stroke * 0.12}
          fill={paint}
        />
      ))}
    </>
  )
}

interface SkyScene {
  palette: SkyPalette
  /** Where the sun or moon sits inside the numerals, both 0–1. */
  discX: number
  discY: number
}

interface SkyNumeralsProps extends SkyScene {
  lines: string[]
  width: number
  height: number
}

/**
 * The clock face. The gradient and the sun share one coordinate system across
 * all digits, so they read as windows onto a single sky.
 */
export function SkyNumerals({ lines, width, height, palette, discX, discY }: SkyNumeralsProps) {
  const id = useId()
  const isStacked = lines.length > 1
  const lineGap = isStacked ? Math.min(width, height) * 0.055 : 0
  const lineHeight = (height - lineGap * (lines.length - 1)) / lines.length

  const layouts = lines.map((text) =>
    layoutNumerals({
      text,
      width,
      height: lineHeight,
      weight: CLOCK_WEIGHT,
      nominalDigits: isStacked ? 2 : 4,
      isTabular: isStacked,
    })
  )
  const usedLineHeight = Math.max(...layouts.map((layout) => layout.height))
  const contentHeight = usedLineHeight * lines.length + lineGap * (lines.length - 1)
  const contentWidth = Math.max(...layouts.map((layout) => layout.width))
  const discRadius = Math.min(contentHeight, contentWidth) * (isStacked ? 0.62 : 0.8)

  if (width <= 0 || height <= 0) return null

  return (
    <svg
      className="numerals"
      width={contentWidth}
      height={contentHeight}
      viewBox={`0 0 ${contentWidth} ${contentHeight}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {lines.map((_, index) => {
          // Undo each line's offset so stacked digits still share one sky.
          const top = -index * (usedLineHeight + lineGap)
          return (
            <g key={index}>
              <linearGradient id={`${id}-sky-${index}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={top + contentHeight}>
                {palette.stops.map((color, stop) => (
                  <stop key={stop} offset={[0, 0.36, 0.72, 1][stop]} stopColor={color} />
                ))}
              </linearGradient>
              <radialGradient
                id={`${id}-disc-${index}`}
                gradientUnits="userSpaceOnUse"
                cx={contentWidth * discX}
                cy={top + contentHeight * discY}
                r={discRadius}
              >
                <stop offset="0" stopColor={palette.disc} stopOpacity={palette.discOpacity} />
                <stop offset="0.215" stopColor={palette.disc} stopOpacity={palette.discOpacity} />
                <stop offset="0.225" stopColor={palette.disc} stopOpacity={palette.discOpacity * 0.5} />
                <stop offset="0.5" stopColor={palette.disc} stopOpacity={palette.discOpacity * 0.16} />
                <stop offset="1" stopColor={palette.disc} stopOpacity="0" />
              </radialGradient>
            </g>
          )
        })}
      </defs>

      {layouts.map((layout, index) => (
        <g key={index} transform={`translate(0 ${index * (usedLineHeight + lineGap)})`}>
          {layout.glyphs.map((glyph, position) => {
            const paints = [`url(#${id}-sky-${index})`, `url(#${id}-disc-${index})`]
            const clipId = `${id}-clip-${index}-${position}`
            if (glyph.char === ":") {
              return paints.map((paint) => (
                <ColonDots key={`${position}-${paint}`} glyph={glyph} stroke={layout.stroke} paint={paint} />
              ))
            }
            return (
              // Keyed by character so that a changed digit is drawn afresh.
              <g key={`${position}-${glyph.char}`} clipPath={`url(#${clipId})`}>
                <clipPath id={clipId}>
                  <rect x={glyph.x} y={glyph.y} width={glyph.width} height={glyph.height} />
                </clipPath>
                {paints.map((paint) => (
                  <path
                    key={paint}
                    className="numeral-stroke"
                    d={glyph.path}
                    pathLength={1}
                    fill="none"
                    stroke={paint}
                    strokeWidth={layout.stroke}
                    strokeMiterlimit={12}
                  />
                ))}
              </g>
            )
          })}
        </g>
      ))}
    </svg>
  )
}

interface NumeralTextProps {
  text: string
  /** Nominal height; the rendered size follows `font-size` when set in em. */
  className?: string
  weight?: number
  aspect?: number
  /** Same width for every digit, so that a changing number never moves its surroundings. */
  isTabular?: boolean
}

const REFERENCE_HEIGHT = 100

/** Single-colour numerals that size with the surrounding font size (1em tall). */
export function NumeralText({ text, className, weight, aspect, isTabular }: NumeralTextProps) {
  const id = useId()
  const layout: NumeralLayout = measureNumerals(text, REFERENCE_HEIGHT, weight, aspect, isTabular)

  return (
    <svg
      className={className}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      style={{ height: "1em", width: `${layout.width / REFERENCE_HEIGHT}em`, flex: "none" }}
      aria-hidden="true"
      focusable="false"
    >
      {layout.glyphs.map((glyph, position) =>
        glyph.char === ":" ? (
          <ColonDots key={position} glyph={glyph} stroke={layout.stroke} paint="currentColor" />
        ) : (
          <g key={position} clipPath={`url(#${id}-${position})`}>
            <clipPath id={`${id}-${position}`}>
              <rect x={glyph.x} y={glyph.y} width={glyph.width} height={glyph.height} />
            </clipPath>
            <path
              d={glyph.path}
              fill="none"
              stroke="currentColor"
              strokeWidth={glyph.char === "°" ? layout.stroke * 0.72 : layout.stroke}
              strokeMiterlimit={12}
            />
          </g>
        )
      )}
    </svg>
  )
}
