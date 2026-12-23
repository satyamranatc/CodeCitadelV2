import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { agoLine, APP_PATH, doing, plainPath } from "@/lib/presence";

test("who someone writes to, or which student is open, never leaves the browser's address", () => {
  const id = "65f000000000000000000001";
  for (const p of [`/messages/${id}`, `/community/people/${id}`, `/community/${id}`, `/community/groups/${id}`, `/attempts/${id}`, `/career/resume/${id}`, `/interview/${id}`, `/verify/${id}`, `/join/${id}`]) expect(plainPath(p)).not.toContain(id);
  expect(plainPath(`/classes/c1/people/${id}`)).toBe("/classes/c1/people"); expect(plainPath("/problems/two-sum?x=secret#y")).toBe("/problems/two-sum"); expect(plainPath("/")).toBe("/");
});
test("the page tells what somebody is doing", () => {
  expect(doing("/exams/e1/take")).toEqual({ text: "Writing an exam", area: "exam", look: { kind: "exam", id: "e1" } });
  expect(doing("/live/s1")).toMatchObject({ text: "In a live class", area: "live" }); expect(doing("/problems/battle/b1").text).toBe("In a battle"); expect(doing("/data-lab/sql/q1").look).toEqual({ kind: "data", id: "q1" });
  expect(doing("/notes/python/for-loops").text).toBe("Reading notes: python, for loops"); expect(doing(APP_PATH).text).toBe("Using the phone app"); expect(doing("/something-new").text).toBe("On CodeCitadel");
});
test("every page in the menu has words of its own", () => {
  const pages = readdirSync("src/app/(app)", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("/page.tsx")).map((f) => `/${f.slice(0, -9).replace(/\[\w+\]/g, "x1")}`);
  expect(pages.length).toBeGreaterThan(60); for (const p of pages) expect([p, doing(plainPath(p)).text]).not.toEqual([p, "On CodeCitadel"]);
});
test("times read like a person would say them", () => { expect(agoLine(20_000)).toBe("Just now"); expect(agoLine(240_000)).toBe("4 min ago"); });
