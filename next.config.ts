import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import { lanAddresses } from "./src/lib/lan";
import { ANDROID_APP } from "./src/lib/site";

/**
 * The address of every server action is made with this key. Left alone, Next.js makes a new key whenever the build cache is
 * lost, and then every page that was already open gets a 409 for each post, like and save. One made from a secret we
 * already have is the same in every build, so an open page keeps working after the site is updated.
 */
if (process.env.AUTH0_SECRET) process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY ??= createHash("sha256").update(`server-actions:${process.env.AUTH0_SECRET}`).digest("base64");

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
  "media-src 'self' blob: data: https://res.cloudinary.com",
  // Face tracker model + LiveKit Cloud WebRTC signaling + direct browser-to-YouTube resumable uploads.
  "connect-src 'self' https://storage.googleapis.com/mediapipe-models/ wss://*.livekit.cloud https://*.livekit.cloud https://api.cloudinary.com https://www.googleapis.com/upload/youtube/v3/",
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
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi open the site while developing.
  ...(!isProd && { allowedDevOrigins: lanAddresses() }),
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  // A post may have six photos. Together they are about 1.5 MB as text, and Next.js alone refuses everything over 1 MB.
  experimental: { optimizePackageImports: ["lucide-react", "motion", "sonner"], serverActions: { bodySizeLimit: "2mb" } },
  serverExternalPackages: ["mongoose", "mammoth", "unpdf"],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Courses belong to the institute's own website. These addresses were public here for a short while.
  async redirects() {
    // These outlines stood under Java until Java Advanced was written.
    const moved = { "java-collections-framework": "lists-and-how-they-work", "exception-handling-and-java-i-o": "exceptions", "concurrency-and-multithreading": "threads", "modern-java-features-java-8-to-21": "modern-java", "jvm-memory-management-and-tuning": "jvm-memory-and-garbage-collection", "testing-and-build-management": "maven-logging-and-testing", "java-deep-internals-and-reflection": "annotations-and-reflection", "interview-preparation-and-practice": "project-and-interview-questions" };
    const dax = { "dax-basics": "what-is-dax", "advanced-dax": "calculate" };
    // Vercel also shows the site under its own name. Pages move to the real address, so Google and shared links know only one. Calls to the API stay as they are.
    const twin = { source: "/:path((?!api/|auth/|_next/).*)", has: [{ type: "host" as const, value: "code-citadel-v2.vercel.app" }], destination: "https://www.codecitadel.in/:path", permanent: true };
    return [twin, ...Object.entries(dax).map(([from, to]) => ({ source: `/notes/power-bi/${from}`, destination: `/notes/power-bi-dax/${to}`, permanent: true })), ...Object.entries(moved).map(([from, to]) => ({ source: `/notes/java/${from}`, destination: `/notes/java-advanced/${to}`, permanent: true })), { source: "/get-app", destination: ANDROID_APP, permanent: false }, { source: "/courses/:path*", destination: "https://www.theprimestep.com/", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/vision/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/:dir(design|email)/:file(.+\\.(?:svg|png))", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/:dir(sakura|audio)/:file", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/voice/:file", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/:file(icon-192.png|icon-512.png|icon-maskable.png|apple-icon.png|icon.svg)", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
