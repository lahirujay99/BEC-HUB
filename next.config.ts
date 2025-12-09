import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 1. INCREASE UPLOAD LIMIT (Server Actions)
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Limit set to 10 Megabytes
    },
  },

  // 2. ALLOW SUPABASE IMAGES (Fix for <Image /> component)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co', // Allow any Supabase project URL
      },
    ],
  },
};

export default nextConfig;