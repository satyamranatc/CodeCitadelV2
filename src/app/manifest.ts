import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CodeCitadel by The Prime Step", short_name: "CodeCitadel", description: "Classes, live questions, assignments and exams.",
    start_url: "/dashboard", scope: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
