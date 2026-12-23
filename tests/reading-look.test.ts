import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { findChapters } from "@/lib/find-chapters";
import { FONTS, GAPS, LOOK_SCRIPT, lookFrom, nextSize, NORMAL, SIZES } from "@/lib/reading-look";

test("only looks we know come back from the browser", () => {
  expect(lookFrom(null)).toEqual(NORMAL); expect(lookFrom("{broken")).toEqual(NORMAL); expect(lookFrom('{"font":"comic","size":7,"page":"paper"}')).toEqual({ ...NORMAL, page: "paper" });
});
test("text grows and shrinks one step at a time and stops at the ends", () => {
  expect(nextSize("", 1)).toBe("l"); expect(nextSize("", -1)).toBe("s"); expect(nextSize("s", -1)).toBe("s"); expect(nextSize("xxl", 1)).toBe("xxl");
});
test("every look has its rule in the stylesheet, and the script that runs first is sound", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  for (const [part, items] of [["font", FONTS], ["size", SIZES], ["gap", GAPS], ["page", [["paper"]]]] as const) for (const [value] of items) if (value) expect(css, value).toContain(`[data-look-${part}="${value}"]`);
  for (const [value, percent] of SIZES) if (value) expect(css).toContain(`[data-look-size="${value}"] [data-read-text] { zoom: ${percent / 100}; }`);
  expect(() => new Function(LOOK_SCRIPT)).not.toThrow();
});
test("a chapter is found by its name first, then by its subject", () => {
  const titles = { "sql/a": "SQL: Joining Tables", "pandas/b": "NumPy, Pandas and Matplotlib: Joining Tables", "python/c": "Python: Loops", "c/d": "C++: First Steps", "git/e": "Git: Undoing Things" };
  expect(findChapters(titles, "join").map((x) => x.path)).toEqual(["sql/a", "pandas/b"]); expect(findChapters(titles, "pandas join")[0]).toMatchObject({ path: "pandas/b", title: "Joining Tables" });
  expect(findChapters(titles, "c++")[0]!.path).toBe("c/d"); expect(findChapters(titles, "j")).toEqual([]); expect(findChapters(titles, "zebra")).toEqual([]);
});
