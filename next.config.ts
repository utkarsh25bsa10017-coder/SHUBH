import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Product images are served straight from Shopify's CDN (it resizes + converts to WebP/AVIF),
  // so we don't spend Vercel image-optimisation quota.
  images: { unoptimized: true },
};

export default nextConfig;
