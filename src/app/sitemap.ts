import type { MetadataRoute } from "next";
import { isReady, NON_IT_PATH, NON_IT_READY, SUBJECTS } from "@/lib/notes";
import { PRACTICE } from "@/lib/practice";
import { SITE_URL } from "@/lib/site";

/** Only pages Google may list, with the day each was last really changed. Unwritten notes join by themselves once they have a `body`. */
export default function sitemap(): MetadataRoute.Sitemap {
  const at = (path: string, lastModified: string) => ({ url: `${SITE_URL}${path}`, lastModified }), NOW = "2026-12-17";
  return [
    at("", "2026-12-30"),
    at("/practice", NOW), ...PRACTICE.map((p) => at(`/practice/${p.slug}`, p.updated)),
    at("/notes", NOW), ...(NON_IT_READY ? [at(NON_IT_PATH, NOW)] : []), ...SUBJECTS.filter((s) => isReady(s) || s.chapters.some((c) => c.guides?.length)).map((s) => at(`/notes/${s.slug}`, NOW)),
    ...SUBJECTS.flatMap((s) => s.chapters.filter((c) => c.body).map((c) => at(`/notes/${s.slug}/${c.slug}`, NOW))),
    at("/verify", NOW), at("/hire", "2026-12-23"), at("/aethria", "2026-12-25"), at("/privacy", "2026-12-30"), at("/terms", "2026-12-18"), at("/delete-account", "2026-12-18"),
  ];
}
