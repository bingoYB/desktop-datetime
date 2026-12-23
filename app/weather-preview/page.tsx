"use client"

import dynamic from "next/dynamic"

const WeatherPreview = dynamic(
  () => import("@/components/WeatherPreview").then((mod) => mod.WeatherPreview),
  { ssr: false }
)

export default function WeatherPreviewPage() {
  return <WeatherPreview />
}
