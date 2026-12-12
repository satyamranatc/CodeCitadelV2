import type { MetadataRoute } from "next";
import { COURSES } from "@/lib/courses";
import { isReady, SUBJECTS } from "@/lib/notes";
import { PRACTICE } from "@/lib/practice";
import { SITE_URL } from "@/lib/site";

/** Only pages Google may list, with the day each was last really changed. Unwritten notes join by themselves once they have a `body`. */
export default function sitemap(): MetadataRoute.Sitemap {
  const at = (path: string, lastModified: string) => ({ url: `${SITE_URL}${path}`, lastModified }), NOW = "2026-12-13";
  return [
    at("", NOW), at("/courses", NOW), ...COURSES.map((c) => at(`/courses/${c.slug}`, c.updated)),
    at("/practice", NOW), ...PRACTICE.map((p) => at(`/practice/${p.slug}`, p.updated)),
    at("/notes", NOW), ...SUBJECTS.filter((s) => isReady(s) || s.chapters.some((c) => c.guides?.length)).map((s) => at(`/notes/${s.slug}`, NOW)),
    ...SUBJECTS.flatMap((s) => s.chapters.filter((c) => c.body).map((c) => at(`/notes/${s.slug}/${c.slug}`, NOW))),
    at("/callback", NOW), at("/verify", NOW),
  ];
}
