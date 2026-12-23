import { expect, it } from "vitest";
import { inviteFor, KIND, kindFor, KINDS, SUGGESTED_TAGS, tagsFor } from "@/lib/post-kinds";

it("asks students what it always did", () => {
  for (const role of ["student", "tester", "fellowship", undefined] as const) {
    for (const k of KINDS) expect(kindFor(k, role)).toEqual(KIND[k]);
    expect(inviteFor(role)).toBe("Share what you're learning"); expect(tagsFor(role)).toEqual(SUGGESTED_TAGS);
  }
});
it("never speaks to staff as if they were students", () => {
  for (const role of ["teacher", "management", "admin"] as const) {
    const said = [inviteFor(role), ...KINDS.flatMap((k) => Object.values(kindFor(k, role))), ...tagsFor(role)].join(" | ");
    expect(said).not.toMatch(/you learn|you're learning|stuck|selflearning|today\?/i);
    expect(new Set(tagsFor(role)).size).toBe(tagsFor(role).length);
  }
  expect(kindFor("talk", "management").ask).toBe("Share news or an announcement with everyone");
  expect(kindFor("talk", "admin")).toEqual(kindFor("talk", "management"));
  expect(kindFor("talk", "teacher").ask).toContain("your students");
});
