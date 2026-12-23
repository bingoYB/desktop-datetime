import { Barlow_Semi_Condensed, Noto_Serif_SC } from "next/font/google"

/** Small figures: temperatures, dates and times of day. */
export const numericFont = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-barlow",
  display: "swap",
})

/**
 * Almanac text. Windows only ships a hairline Song face, so this one is
 * self-hosted; browsers fetch just the character slices that are on screen.
 */
export const serifFont = Noto_Serif_SC({
  weight: "600",
  variable: "--font-noto-serif-sc",
  display: "swap",
  preload: false,
})
