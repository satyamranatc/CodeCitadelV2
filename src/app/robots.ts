import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Crawlers may look at everything except what is listed here. Signed-in pages send them to /login, which says "don't index me",
 * and a page that is only blocked here could still be listed by its address. Certificate results hold names, so even bots that ignore that stay out.
 */
const CLOSED = ["/api/", "/auth/", "/verify?", "/verify/"];
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: CLOSED },
      { userAgent: AI_BOTS, allow: "/", disallow: CLOSED },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
