import type { NextConfig } from "next";

// Bewusst ohne cacheComponents: die App ist (fürs MVP) client-seitig
// und redet direkt mit Supabase – weniger Fallstricke im Hackathon.
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
