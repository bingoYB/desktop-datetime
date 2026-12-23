import type { NextConfig } from "next";

// Cloudflare Pages builds with NODE_OPTIONS=--use-openssl-ca. Node 20.9 refuses to
// hand that flag to worker threads, which Turbopack needs, so drop it for them.
if (process.env.NODE_OPTIONS) {
  process.env.NODE_OPTIONS = process.env.NODE_OPTIONS
    .split(/\s+/)
    .filter((option) => option !== "--use-openssl-ca")
    .join(" ");
}

const nextConfig: NextConfig = {
  output: 'export',

  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true, // 核心配置：禁用内置图片优化
  },
};

export default nextConfig;
