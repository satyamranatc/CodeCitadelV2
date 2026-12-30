import { describe, expect, it } from "vitest";
import { DEFAULT_PROJECT_SECTIONS, ideaMatchesSection, sectionSlug } from "@/lib/project-sections";
import { REACT_TRACK_PROJECTS } from "@/lib/react-projects-catalog";

describe("dynamic project sections", () => {
  it("includes React and Backend starter sections by default", () => {
    const names = DEFAULT_PROJECT_SECTIONS.map((s) => s.name);
    expect(names).toEqual(["React", "Backend"]);
    expect(DEFAULT_PROJECT_SECTIONS.every((s) => s.published)).toBe(true);
  });

  it("normalizes slugs cleanly", () => {
    expect(sectionSlug("React")).toBe("react");
    expect(sectionSlug("Backend & APIs")).toBe("backend-apis");
    expect(sectionSlug("   ")).toBe("section");
  });

  it("matches project idea subjects case-insensitively", () => {
    const reactSec = DEFAULT_PROJECT_SECTIONS[0]!;
    const backendSec = DEFAULT_PROJECT_SECTIONS[1]!;

    expect(ideaMatchesSection("React", reactSec)).toBe(true);
    expect(ideaMatchesSection("react", reactSec)).toBe(true);
    expect(ideaMatchesSection("SQL", reactSec)).toBe(false);

    expect(ideaMatchesSection("Backend", backendSec)).toBe(true);
    expect(ideaMatchesSection("SQL", backendSec)).toBe(true);
    expect(ideaMatchesSection("Spring Boot", backendSec)).toBe(true);
    expect(ideaMatchesSection("REST API Testing", backendSec)).toBe(true);
    expect(ideaMatchesSection("Python", backendSec)).toBe(false);
  });

  it("defines 9 valid 3-level React track projects within schema limits", () => {
    expect(REACT_TRACK_PROJECTS).toHaveLength(9);
    expect(REACT_TRACK_PROJECTS.filter((p) => p.level === 1)).toHaveLength(3);
    expect(REACT_TRACK_PROJECTS.filter((p) => p.level === 2)).toHaveLength(3);
    expect(REACT_TRACK_PROJECTS.filter((p) => p.level === 3)).toHaveLength(3);

    for (const p of REACT_TRACK_PROJECTS) {
      expect(p.subject).toBe("React");
      expect(p.title.length).toBeLessThanOrEqual(100);
      expect(p.summary.length).toBeLessThanOrEqual(600);
      expect(p.steps.length).toBeGreaterThanOrEqual(6);
      expect(p.steps.length).toBeLessThanOrEqual(12);
      expect(p.steps.every((s) => s.length <= 200)).toBe(true);
      expect(p.skills.length).toBeGreaterThanOrEqual(4);
      expect(p.skills.length).toBeLessThanOrEqual(8);
      expect(p.skills.every((s) => s.length <= 30)).toBe(true);
    }
  });
});
