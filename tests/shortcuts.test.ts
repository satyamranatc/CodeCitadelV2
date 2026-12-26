import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { SHORTCUTS } from "@/components/shortcuts";

test("every short link on the home screen opens a real page, and each person gets eight different ones", () => {
  for (const [role, list] of Object.entries(SHORTCUTS)) {
    expect(new Set(list.map(([href]) => href)).size, role).toBe(8); expect(list).toHaveLength(8);
    for (const [href, name] of list) { expect(["(app)", "(public)"].some((g) => existsSync(`src/app/${g}${href}/page.tsx`)), href).toBe(true); expect(name.length, name).toBeLessThanOrEqual(12); }
  }
});
