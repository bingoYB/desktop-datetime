/**
 * Parametric numerals. Each glyph is a centre line drawn for the exact box it
 * has to fill, so digits stretch with the screen while the stroke stays even.
 * A font would have to be scaled or distorted to do the same.
 */

/** Relative advance widths; everything else is one unit wide. */
const UNIT_WIDTHS: Record<string, number> = { "1": 0.62, "-": 0.55, "°": 0.42 }
/** Slightly squarer than a circular corner (0.5523). */
const CORNER_TENSION = 0.6
const GAP_RATIO = 0.42
const COLON_RATIO = 1.02
/** Horizontal strokes eat into squat digits first, so height limits weight too. */
const MAX_STROKE_TO_HEIGHT = 0.19
const MAX_ASPECT = 1.16
const MIN_ASPECT = 0.42

export interface Glyph {
  char: string
  x: number
  y: number
  width: number
  height: number
  path: string
}

export interface NumeralLayout {
  glyphs: Glyph[]
  stroke: number
  width: number
  height: number
}

type Mapper = (x: number, y: number) => [number, number]

class Pen {
  private parts: string[] = []
  private x = 0
  private y = 0

  constructor(private readonly map: Mapper) {}

  private point(x: number, y: number): string {
    const [mappedX, mappedY] = this.map(x, y)
    return `${mappedX.toFixed(2)} ${mappedY.toFixed(2)}`
  }

  move(x: number, y: number): this {
    this.parts.push(`M${this.point(x, y)}`)
    return this.at(x, y)
  }

  line(x: number, y: number): this {
    this.parts.push(`L${this.point(x, y)}`)
    return this.at(x, y)
  }

  curve(x1: number, y1: number, x2: number, y2: number, x: number, y: number): this {
    this.parts.push(`C${this.point(x1, y1)} ${this.point(x2, y2)} ${this.point(x, y)}`)
    return this.at(x, y)
  }

  /** Quarter turn towards (x, y), bending around the given corner. */
  turn(cornerX: number, cornerY: number, x: number, y: number): this {
    return this.curve(
      this.x + (cornerX - this.x) * CORNER_TENSION,
      this.y + (cornerY - this.y) * CORNER_TENSION,
      x + (cornerX - x) * CORNER_TENSION,
      y + (cornerY - y) * CORNER_TENSION,
      x,
      y
    )
  }

  close(): this {
    this.parts.push("Z")
    return this
  }

  toString(): string {
    return this.parts.join("")
  }

  private at(x: number, y: number): this {
    this.x = x
    this.y = y
    return this
  }
}

function loop(pen: Pen, x: number, y: number, w: number, h: number, r: number): Pen {
  return pen
    .move(x + r, y)
    .line(x + w - r, y)
    .turn(x + w, y, x + w, y + r)
    .line(x + w, y + h - r)
    .turn(x + w, y + h, x + w - r, y + h)
    .line(x + r, y + h)
    .turn(x, y + h, x, y + h - r)
    .line(x, y + r)
    .turn(x, y, x + r, y)
    .close()
}

function drawGlyph(
  char: string,
  x: number,
  y: number,
  width: number,
  height: number,
  stroke: number,
  /** Narrow boxes get a 1 with a plain stem; wide ones a foot, so the box stays filled. */
  hasFoot = width > height * 0.8
): string {
  // The centre line sits half a stroke inside the box.
  const w = width - stroke
  const h = height - stroke
  const inset = stroke / 2
  const r = Math.min(w / 2, h / 4)
  const tail = Math.min(stroke * 0.2, h * 0.05)
  const upright: Mapper = (px, py) => [x + inset + px, y + inset + py]
  const rotated: Mapper = (px, py) => [x + inset + w - px, y + inset + h - py]
  const pen = new Pen(char === "9" ? rotated : upright)

  switch (char) {
    case "0":
      return loop(pen, 0, 0, w, h, r).toString()
    case "1": {
      const stem = hasFoot ? w * 0.54 : w
      const drop = h * 0.2
      // Start outside the box: the clip then cuts the flag off vertically.
      const lead = -inset - stroke
      const startX = hasFoot ? w * 0.02 : 0
      pen
        .move(startX + lead, drop - (lead * drop) / (stem - startX))
        .line(stem, 0)
        .line(stem, h + inset)
      if (hasFoot) pen.move(-inset, h).line(w + inset, h)
      return pen.toString()
    }
    case "2": {
      const shoulder = Math.max(r, h * 0.3)
      return pen
        .move(0, r + tail)
        .line(0, r)
        .turn(0, 0, r, 0)
        .line(w - r, 0)
        .turn(w, 0, w, r)
        .line(w, shoulder)
        .curve(w, h * 0.62, 0, h * 0.6, 0, h)
        .line(w + inset, h)
        .toString()
    }
    case "3": {
      const waist = h * 0.485
      const top = Math.min(r, waist / 2)
      return pen
        .move(0, top + tail)
        .line(0, top)
        .turn(0, 0, top, 0)
        .line(w - top, 0)
        .turn(w, 0, w, top)
        .line(w, waist - top)
        .turn(w, waist, w - top, waist)
        .line(w * 0.3, waist)
        .move(w - r, waist)
        .turn(w, waist, w, waist + r)
        .line(w, h - r)
        .turn(w, h, w - r, h)
        .line(r, h)
        .turn(0, h, 0, h - r)
        .line(0, h - r - tail)
        .toString()
    }
    case "4": {
      const stem = w * 0.76
      const bar = h * 0.72
      return pen
        .move(stem, h + inset)
        .line(stem, 0)
        .line(0, bar)
        .line(w + inset, bar)
        .toString()
    }
    case "5": {
      const bowl = h * 0.42
      return pen
        .move(w + inset * 0.5, 0)
        .line(0, 0)
        .line(0, bowl + inset)
        .move(-inset, bowl)
        .line(w - r, bowl)
        .turn(w, bowl, w, bowl + r)
        .line(w, h - r)
        .turn(w, h, w - r, h)
        .line(r, h)
        .turn(0, h, 0, h - r)
        .line(0, h - r - tail)
        .toString()
    }
    case "6":
    case "9": {
      const bowl = h * 0.43
      return pen
        .move(w, r + tail)
        .line(w, r)
        .turn(w, 0, w - r, 0)
        .line(r, 0)
        .turn(0, 0, 0, r)
        .line(0, h - r)
        .turn(0, h, r, h)
        .line(w - r, h)
        .turn(w, h, w, h - r)
        .line(w, bowl + r)
        .turn(w, bowl, w - r, bowl)
        .line(r, bowl)
        .turn(0, bowl, 0, bowl + r)
        .toString()
    }
    case "7":
      return pen.move(-inset, 0).line(w, 0).line(w * 0.3, h + stroke).toString()
    case "8": {
      const waist = h * 0.475
      const shrink = w * 0.035
      const top = Math.min(r, waist / 2)
      loop(pen, shrink, 0, w - shrink * 2, waist, top)
      return loop(pen, 0, waist, w, h - waist, r).toString()
    }
    case "-":
      return pen.move(-inset, h / 2).line(w + inset, h / 2).toString()
    case "°": {
      const ring = Math.max(w, stroke * 0.9)
      return loop(pen, 0, 0, ring, ring, ring / 2).toString()
    }
    default:
      return ""
  }
}

/** Lay a line of numerals out so that it fills the given box. */
export function layoutNumerals(options: {
  text: string
  width: number
  height: number
  weight: number
  /** Digits the stroke is sized for, so weight does not jump when a 1 appears. */
  nominalDigits: number
  /** Give every digit the same width, so stacked lines form a grid. */
  isTabular: boolean
}): NumeralLayout {
  const chars = [...options.text]
  const colons = chars.filter((char) => char === ":").length
  const unitWidth = (char: string) => (options.isTabular ? 1 : UNIT_WIDTHS[char] ?? 1)
  const units = chars.reduce((sum, char) => sum + (char === ":" ? 0 : unitWidth(char)), 0)
  const gaps = chars.length - 1

  // width = unit * units + stroke * (colons + gaps), with stroke = weight * unit.
  const nominalUnit =
    options.width /
    (options.nominalDigits +
      options.weight * (colons * COLON_RATIO + (options.nominalDigits + colons - 1) * GAP_RATIO))
  const stroke = Math.min(options.weight * nominalUnit, options.height * MAX_STROKE_TO_HEIGHT)
  const gap = stroke * GAP_RATIO
  const available = (options.width - stroke * COLON_RATIO * colons - gap * gaps) / units
  const unit = Math.min(available, options.height * MAX_ASPECT)
  const height = Math.min(options.height, unit / MIN_ASPECT)

  let x = 0
  const glyphs = chars.map((char) => {
    const width = char === ":" ? stroke * COLON_RATIO : unitWidth(char) * unit
    const glyph = { char, x, y: 0, width, height, path: drawGlyph(char, x, 0, width, height, stroke) }
    x += width + gap
    return glyph
  })

  return { glyphs, stroke, width: x - gap, height }
}

/** Lay numerals out at a fixed height with their natural proportions, or all equally wide when tabular. */
export function measureNumerals(
  text: string,
  height: number,
  weight = 0.26,
  aspect = 0.6,
  isTabular = false
): NumeralLayout {
  const unit = height * aspect
  const stroke = unit * weight
  const gap = stroke * 0.62
  let x = 0

  const glyphs = [...text].map((char) => {
    const isRing = char === "°"
    const width = char === ":" ? stroke : isRing ? unit * 0.46 : (isTabular ? 1 : UNIT_WIDTHS[char] ?? 1) * unit
    const glyph = {
      char,
      x,
      y: 0,
      width,
      height,
      path: drawGlyph(char, x, 0, width, height, isRing ? stroke * 0.72 : stroke, isTabular),
    }
    x += width + gap
    return glyph
  })

  return { glyphs, stroke, width: x - gap, height }
}
