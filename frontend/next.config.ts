import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // ✅ FIX: Skip Next.js image optimization entirely
    // This makes <Image> load URLs directly without proxying through the server
    // Fixes ETIMEDOUT errors when Next.js tries to fetch & optimize remote images
    unoptimized: true,
  },
};

export default nextConfig;
