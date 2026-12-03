import type { NextConfig } from "next";

// On github.io the site lives under /portfolio; on the custom domain (and Vercel) at the root.
// The deploy workflow sets NEXT_PUBLIC_BASE_PATH, so no change is needed when moving to Vercel.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
