import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  images: {
    remotePatterns: [
      // Wildcard: allow any https image URL (covers admin-uploaded URLs from any host)
      {
        protocol: "https",
        hostname: "**",
      },
      // Also allow http for local dev environments
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
