import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { REACTS } from "@/lib/aethria-fun";
import { isMovie, isOutfit, lasts, MOVIES, PROPS } from "@/lib/aethria-moods";
import { BACK, callOf, careFor, CHEER, type Counts, FUNNY, GONE, hello, jokesFrom, toYou, wayOf, WELCOME } from "@/lib/aethria-says";
import type { Role } from "@/lib/types";

const NONE: Counts = { classes: 0, live: 0, held: 0, online: 0, students: 0, posts: 0, solved: 0 }, BUSY: Counts = { classes: 12, live: 3, held: 7, online: 41, students: 240, posts: 9, solved: 63 };
const ROLES: Role[] = ["student", "tester", "fellowship", "teacher", "management", "management_plus", "admin"];

test("Sir and Ma’am are only ever said to somebody who chose it", () => {
  expect(callOf("Omkar Joshi", "sir")).toBe("Omkar Sir"); expect(callOf("Priya Verma", "maam")).toBe("Priya Ma’am");
  for (const n of ["Omkar Joshi", "Priya Verma", "Kiran Rao"]) for (const c of [null, undefined, "name"] as const) expect(callOf(n, c)).toBe(n.split(" ")[0]);
  expect(wayOf("sir", "Kiran Rao")).toBe("Kiran Sir"); expect(wayOf("maam", "Kiran Rao")).toBe("Kiran Ma’am"); expect(wayOf("name", "Kiran Rao")).toBe("Just Kiran");
});
test("a name that says nothing is left out, and the line still reads well", () => {
  for (const n of ["", " ", "New Student", "a@b.com", "X"]) expect(callOf(n), n).toBe("");
  expect(toYou("Drink water, {you}!", "Satyam Sir")).toBe("Drink water, Satyam Sir!"); expect(toYou("Drink water, {you}!", "")).toBe("Drink water!"); expect(toYou("It’s late, {you}. Sleep is a feature.", "")).toBe("It’s late. Sleep is a feature.");
  expect(hello(8, "Asha")).toBe("Good morning, Asha!"); expect(hello(14, "")).toBe("Good afternoon!"); expect(hello(23, "Asha")).toBe("Up late, Asha?");
});
const all = () => [...CHEER, ...FUNNY, ...WELCOME, ...GONE, ...BACK, ...[2, 8, 13, 16, 19, 23].flatMap((h) => careFor(h).map(([, l]) => l)), ...ROLES.flatMap((r) => [...jokesFrom(r, NONE), ...jokesFrom(r, BUSY)]), ...Object.values(REACTS).flat()];
test("every line is short, has no dash as a pause, and works without a name", () => {
  for (const l of all()) { expect(l.length, l).toBeLessThan(72); expect(l, l).not.toMatch(/ [–—-] |—/); expect(l.startsWith("{you}"), l).toBe(false); for (const who of ["", "Satyam Sir"]) expect(toYou(l, who), l).not.toMatch(/[{}]|  | [,.!?]|^[a-z]/); }
});
test("reminders fit the hour, and water is always among them", () => {
  for (let h = 0; h < 24; h++) { const c = careFor(h); expect(c.some(([m]) => m === "drink"), String(h)).toBe(true); for (const [m] of c) expect(isOutfit(m)).toBe(true); }
  expect(careFor(23).some(([, l]) => /late/.test(l))).toBe(true); expect(careFor(9).some(([, l]) => /late|Lunch/.test(l))).toBe(false); expect(careFor(13).some(([, l]) => /Lunch/.test(l))).toBe(true);
});
test("jokes use the real numbers, never a mark, and don’t laugh at a quiet day", () => {
  for (const r of ROLES) { for (const l of jokesFrom(r, BUSY)) expect(l, l).not.toMatch(/mark|score|fail|absent|%|average|attendance/i); for (const l of jokesFrom(r, NONE)) expect(l, l).not.toMatch(/\b0\b/); }
  expect(jokesFrom("management", BUSY).join(" ")).toMatch(/7 classes held today/); expect(jokesFrom("management", { ...NONE, held: 1 }).join(" ")).toMatch(/1 class held today/);
  // What the whole institute is doing is not for a student.
  const forStudent = jokesFrom("student", BUSY).join(" "); expect(forStudent).toMatch(/63 problems/); expect(forStudent).not.toMatch(/41|240|12 classes/);
});
test("every costume and every prop has something to say, a sound and a length", () => {
  const sounds = readFileSync("src/components/chime.ts", "utf8"), css = readFileSync("src/components/aethria-costumes.css", "utf8"), drawn = readFileSync("src/components/aethria-costumes.tsx", "utf8");
  expect(MOVIES.length).toBe(16); expect(new Set([...MOVIES, ...PROPS].map(([m]) => m)).size).toBe(MOVIES.length + PROPS.length);
  for (const [m, ms] of [...MOVIES, ...PROPS]) { expect(REACTS[m].length, m).toBeGreaterThan(1); expect(sounds, m).toMatch(new RegExp(`^  ${m}: \\{`, "m")); expect(css, m).toContain(`[data-mood="${m}"]`); expect(drawn, m).toContain(`case "${m}"`); expect(lasts(m)).toBe(ms); expect(ms).toBeLessThan(6000); }
  expect(isMovie("drink")).toBe(false); expect(isOutfit("calm")).toBe(false);
});
test("the costumes move only what is cheap to move, and wait until they are needed", () => {
  const css = readFileSync("src/components/aethria-costumes.css", "utf8");
  for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})+)/g)) for (const [, rule] of body!.matchAll(/\{([^{}]*)\}/g)) for (const p of rule!.split(";").map((x) => x.split(":")[0]!.trim()).filter(Boolean)) expect(["transform", "opacity", "stroke-dashoffset"], p).toContain(p);
  // A plain import would put all of them into the first download of every page with the mascot.
  for (const f of ["aethria-mascot", "aethria-roams", "aethria-desk", "aethria-home"]) expect(readFileSync(`src/components/${f}.tsx`, "utf8"), f).not.toMatch(/from "\.\/aethria-costumes"/);
});
