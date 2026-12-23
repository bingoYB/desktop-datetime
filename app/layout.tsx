import type { Metadata, Viewport } from "next";
import { numericFont, serifFont } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "桌面日历时钟",
  description: "桌面全屏日历、实时时钟与天气信息面板",
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d1016",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='zh-CN' className={`${numericFont.variable} ${serifFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
