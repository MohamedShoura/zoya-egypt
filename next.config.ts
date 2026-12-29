import type { NextConfig } from "next";
import { REDIRECTS } from "./src/lib/redirects";

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "@react-pdf/renderer", "sharp"],
  images: { formats: ["image/avif", "image/webp"], qualities: [60, 75], deviceSizes: [430, 768, 1080, 1440, 1920], minimumCacheTTL: 2678400 },
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: "8mb" } },
  async redirects() {
    return REDIRECTS;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};
export default config;
