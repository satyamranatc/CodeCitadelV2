import type { NextConfig } from "next";
import { ANDROID_APP } from "./src/lib/site";

const isProd = process.env.NODE_ENV === "production";
// Scripts need 'unsafe-inline' for Next's inline bootstrap and the theme script; a nonce would force every
// page to render dynamically. Everything else is locked down. Labs shows its code editor from OneCompiler. Question images may come from any https host.
const csp = [
  "default-src 'self'",
  // Compiling WebAssembly is what the interview's face tracker needs. It doesn't allow eval.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // The speaking coach plays its voice from memory, after one silent sound that lets phones play it.
  "media-src 'self' blob: data:",
  // The face tracker's model is a public file. Nothing about the student is sent for it.
  "connect-src 'self' https://storage.googleapis.com/mediapipe-models/",
  "frame-src https://onecompiler.com https://www.youtube-nocookie.com https://www.youtube.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  ...(isProd ? [{ key: "Content-Security-Policy", value: csp }] : []),
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  experimental: { optimizePackageImports: ["lucide-react", "motion", "sonner"] },
  serverExternalPackages: ["mongoose", "mammoth", "unpdf"],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Courses belong to the institute's own website. These addresses were public here for a short while.
  async redirects() {
    return [{ source: "/get-app", destination: ANDROID_APP, permanent: false }, { source: "/courses/:path*", destination: "https://www.theprimestep.com/", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/vision/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/:file(icon-192.png|icon-512.png|icon-maskable.png|apple-icon.png|icon.svg)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
