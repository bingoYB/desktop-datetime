import localFont from "next/font/local"

/** Small figures: temperatures, dates and times of day. */
export const numericFont = localFont({
  src: [
    { path: "../assets/fonts/barlow-semi-condensed-500-latin.woff2", weight: "500" },
    { path: "../assets/fonts/barlow-semi-condensed-600-latin.woff2", weight: "600" },
  ],
  variable: "--font-barlow",
  display: "swap",
  adjustFontFallback: false,
})

/**
 * Lunar dates and almanac headings. Windows only ships a hairline Song face, so
 * a subset travels with the app; see assets/fonts/README.md for its characters.
 */
export const serifFont = localFont({
  src: "../assets/fonts/noto-serif-sc-600-almanac.woff2",
  weight: "600",
  variable: "--font-noto-serif-sc",
  display: "swap",
  adjustFontFallback: false,
})
