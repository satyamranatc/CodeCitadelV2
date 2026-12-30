import type { ProjectSectionAccent } from "./types";

export const PROJECT_SECTION_ACCENTS: { id: ProjectSectionAccent; label: string; dot: string }[] = [
  { id: "indigo", label: "Indigo", dot: "bg-[#4f46e5]" },
  { id: "teal", label: "Teal", dot: "bg-teal-600" },
  { id: "violet", label: "Violet", dot: "bg-violet-600" },
  { id: "sky", label: "Sky", dot: "bg-sky-600" },
  { id: "amber", label: "Amber", dot: "bg-amber-500" },
  { id: "rose", label: "Rose", dot: "bg-rose-600" },
];

export interface DefaultProjectSectionSeed {
  name: string;
  slug: string;
  subtitle: string;
  badge: string;
  accent: ProjectSectionAccent;
  tags: string[];
  subjects: string[];
  ctaUrl: string;
  order: number;
  published: boolean;
}

/** Starter dynamic card sections seeded under The Architect (satyamranatc@gmail.com). */
export const DEFAULT_PROJECT_SECTIONS: readonly DefaultProjectSectionSeed[] = [
  {
    name: "React",
    slug: "react",
    subtitle: "Build interactive interfaces, reusable components, hooks, state flows, and production-ready web apps.",
    badge: "Frontend",
    accent: "indigo",
    tags: ["Components", "Hooks", "State", "UI"],
    subjects: ["React"],
    ctaUrl: "",
    order: 0,
    published: true,
  },
  {
    name: "Backend",
    slug: "backend",
    subtitle: "Architect REST APIs, relational and NoSQL databases, authentication flows, and reliable server systems.",
    badge: "Server & APIs",
    accent: "teal",
    tags: ["APIs", "Databases", "Auth", "Architecture"],
    subjects: ["Backend", "SQL", "Spring Boot", "REST API Testing"],
    ctaUrl: "",
    order: 1,
    published: true,
  },
];

export function sectionSlug(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "section";
}

/** Case-insensitive check for whether a ProjectIdea subject belongs to a dynamic ProjectSection card. */
export function ideaMatchesSection(
  ideaSubject: string,
  section: { name: string; subjects: string[] },
): boolean {
  const needle = ideaSubject.trim().toLowerCase();
  if (!needle) return false;
  const targets = section.subjects.length > 0 ? section.subjects : [section.name];
  return targets.some((t) => {
    const clean = t.trim().toLowerCase();
    return clean === needle || needle.includes(clean);
  });
}
