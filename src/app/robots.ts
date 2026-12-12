import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const PUBLIC = ["/$", "/verify$", "/callback$", "/llms.txt", "/_next/static/"];
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: PUBLIC, disallow: "/" },
      { userAgent: AI_BOTS, allow: PUBLIC, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
